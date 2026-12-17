import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ClipboardList,
  Clock,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Award,
  Search,
  Send,
  BookOpen,
  CalendarClock,
  Link2,
  XCircle,
  RefreshCw,
} from 'lucide-react';
import { assignmentService } from '../../services/assignmentService.js';
import { submissionService } from '../../services/submissionService.js';
import { useToast } from '../../hooks/useToast.js';
import PageHeader from '../../components/ui/PageHeader.jsx';
import StatCard from '../../components/dashboard/StatCard.jsx';
import { Card } from '../../components/ui/Card.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Modal from '../../components/ui/Modal.jsx';
import Tabs from '../../components/ui/Tabs.jsx';
import Input, { Textarea } from '../../components/ui/Input.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import Spinner from '../../components/ui/Spinner.jsx';
import { daysUntil, formatDate, formatDateTime, relativeDue } from '../../utils/format.js';
import { SUBMISSION_STATUS_META } from '../../utils/constants.js';

const STATUS_META = {
  pending: { label: 'Pending', variant: 'warning' },
  submitted: { label: 'Submitted', variant: 'info' },
  late: { label: 'Late submission', variant: 'warning' },
  graded: { label: 'Graded', variant: 'success' },
  overdue: { label: 'Overdue', variant: 'danger' },
};

const getUiStatus = (assignment) => {
  const sub = assignment.mySubmission;
  if (sub?.status === 'graded') return 'graded';
  if (sub?.status === 'submitted') return 'submitted';
  if (sub?.status === 'late') return 'late';
  const isPast = new Date(assignment.dueDate) < new Date();
  if (!assignment.isActive || isPast) return 'overdue';
  return 'pending';
};

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'submitted', label: 'Submitted' },
  { key: 'graded', label: 'Graded' },
  { key: 'overdue', label: 'Overdue' },
];

const StudentAssignments = () => {
  const toast = useToast();
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [form, setForm] = useState({ content: '', fileUrl: '' });
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await assignmentService.list({ limit: 100 });
      setAssignments(res.data);
    } catch (err) {
      setError(err.message || 'Unable to load assignments');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const enriched = useMemo(
    () => assignments.map((a) => ({ ...a, uiStatus: getUiStatus(a) })),
    [assignments]
  );

  const counts = useMemo(() => {
    const base = { all: enriched.length, pending: 0, submitted: 0, graded: 0, overdue: 0 };
    enriched.forEach((a) => {
      if (a.uiStatus === 'pending') base.pending += 1;
      else if (a.uiStatus === 'submitted' || a.uiStatus === 'late') base.submitted += 1;
      else if (a.uiStatus === 'graded') base.graded += 1;
      else if (a.uiStatus === 'overdue') base.overdue += 1;
    });
    return base;
  }, [enriched]);

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    return enriched.filter((a) => {
      if (tab === 'pending' && a.uiStatus !== 'pending') return false;
      if (tab === 'submitted' && !['submitted', 'late'].includes(a.uiStatus)) return false;
      if (tab === 'graded' && a.uiStatus !== 'graded') return false;
      if (tab === 'overdue' && a.uiStatus !== 'overdue') return false;
      if (!query) return true;
      return (
        a.title.toLowerCase().includes(query) ||
        (a.subject?.name || '').toLowerCase().includes(query) ||
        (a.subject?.code || '').toLowerCase().includes(query)
      );
    });
  }, [enriched, tab, search]);

  const openAssignment = async (assignment) => {
    setModalOpen(true);
    setDetail(null);
    setForm({ content: '', fileUrl: '' });
    setFormErrors({});
    setDetailLoading(true);
    try {
      const res = await assignmentService.getById(assignment._id);
      const data = res.data;
      setDetail(data);
      if (data.mySubmission && data.mySubmission.status !== 'graded') {
        setForm({
          content: data.mySubmission.content || '',
          fileUrl: data.mySubmission.fileUrl || '',
        });
      }
    } catch (err) {
      toast.error(err.message || 'Unable to load assignment');
      setModalOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const errors = {};
    if (!form.content.trim()) errors.content = 'Please write your answer or a summary of your work';
    if (form.fileUrl.trim() && !/^https?:\/\/.+/i.test(form.fileUrl.trim())) {
      errors.fileUrl = 'Enter a valid URL starting with http:// or https://';
    }
    setFormErrors(errors);
    if (Object.keys(errors).length) return;

    setSaving(true);
    try {
      const payload = { assignmentId: detail._id, content: form.content.trim() };
      if (form.fileUrl.trim()) payload.fileUrl = form.fileUrl.trim();
      const res = await submissionService.submit(payload);
      toast.success(res.message || 'Assignment submitted successfully');
      setModalOpen(false);
      load();
    } catch (err) {
      if (err.errors?.length) {
        const fieldErrors = {};
        err.errors.forEach((e) => {
          fieldErrors[e.field] = e.message;
        });
        setFormErrors(fieldErrors);
      }
      toast.error(err.message || 'Unable to submit assignment');
    } finally {
      setSaving(false);
    }
  };

  if (loading && !assignments.length && !error) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-7 w-44" />
          <Skeleton className="h-4 w-80" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <StatCard key={i} loading />
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <Card key={i} className="p-6">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="mt-3 h-4 w-full" />
              <Skeleton className="mt-2 h-4 w-2/3" />
              <Skeleton className="mt-5 h-9 w-28" />
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error && !assignments.length) {
    return (
      <Card>
        <ErrorState message={error} onRetry={load} />
      </Card>
    );
  }

  const mySubmission = detail?.mySubmission;
  const isGraded = mySubmission?.status === 'graded';
  const canSubmit = detail && detail.isActive && !isGraded;
  const isLateNow = detail ? new Date(detail.dueDate) < new Date() : false;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assignments"
        description="View assignments for your class, submit your work and check your grades."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Pending"
          value={counts.pending}
          hint="Not submitted yet"
          icon={Clock}
          tone="amber"
        />
        <StatCard
          label="Submitted"
          value={counts.submitted}
          hint="Awaiting evaluation"
          icon={Send}
          tone="sky"
        />
        <StatCard
          label="Graded"
          value={counts.graded}
          hint="Marks published"
          icon={Award}
          tone="emerald"
        />
        <StatCard
          label="Overdue"
          value={counts.overdue}
          hint="Missed deadlines or closed"
          icon={AlertTriangle}
          tone="rose"
        />
      </div>

      <Card>
        <div className="flex flex-col gap-4 px-5 pt-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <Tabs
            tabs={TABS.map((t) => ({ ...t, count: counts[t.key] }))}
            value={tab}
            onChange={setTab}
          />
          <Input
            icon={Search}
            placeholder="Search assignments..."
            className="w-full lg:w-72"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {visible.length ? (
          <div className="grid gap-4 px-5 py-5 sm:px-6 lg:grid-cols-2">
            {visible.map((assignment) => {
              const meta = STATUS_META[assignment.uiStatus];
              const days = daysUntil(assignment.dueDate);
              const sub = assignment.mySubmission;
              return (
                <article
                  key={assignment._id}
                  className="flex flex-col rounded-xl border border-slate-200/80 bg-white p-5 transition-shadow hover:shadow-card"
                >
                  <div className="flex items-start justify-between gap-3">
                    <Badge variant="info">
                      <BookOpen className="h-3.5 w-3.5" />
                      {assignment.subject?.code || 'Subject'}
                    </Badge>
                    <Badge variant={meta.variant} dot>
                      {meta.label}
                    </Badge>
                  </div>

                  <h3 className="mt-3 text-base font-semibold text-slate-900">{assignment.title}</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {assignment.subject?.name} · {assignment.teacher?.user?.name || 'Faculty'}
                  </p>
                  <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-slate-600">
                    {assignment.description}
                  </p>

                  {isGradedFor(sub) && (
                    <div className="mt-3 inline-flex w-fit items-center gap-2 rounded-lg bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-700">
                      <Award className="h-4 w-4" />
                      {sub.marksAwarded} / {assignment.maxMarks} marks
                    </div>
                  )}

                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarClock className="h-3.5 w-3.5" />
                      Due {formatDate(assignment.dueDate)}
                    </span>
                    {assignment.uiStatus === 'pending' && (
                      <span
                        className={`font-medium ${
                          days <= 2 ? 'text-amber-600' : 'text-slate-600'
                        }`}
                      >
                        {relativeDue(assignment.dueDate)}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1.5">
                      <FileText className="h-3.5 w-3.5" />
                      {assignment.maxMarks} marks
                    </span>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
                    <span className="text-xs text-slate-400">
                      {sub?.submittedAt
                        ? `Submitted ${formatDateTime(sub.submittedAt)}`
                        : assignment.isActive
                          ? 'Submissions open'
                          : 'Submissions closed'}
                    </span>
                    <Button
                      size="sm"
                      variant={assignment.uiStatus === 'pending' ? 'primary' : 'secondary'}
                      icon={
                        assignment.uiStatus === 'pending'
                          ? Send
                          : assignment.uiStatus === 'overdue'
                            ? XCircle
                            : assignment.uiStatus === 'graded'
                              ? Award
                              : FileText
                      }
                      onClick={() => openAssignment(assignment)}
                    >
                      {assignment.uiStatus === 'pending'
                        ? 'Submit'
                        : assignment.uiStatus === 'graded'
                          ? 'View grade'
                          : assignment.uiStatus === 'overdue'
                            ? 'View details'
                            : 'View / update'}
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={ClipboardList}
            title={search ? 'No assignments match your search' : 'Nothing here'}
            description={
              search
                ? 'Try a different title, subject name or code.'
                : tab === 'pending'
                  ? 'You have no pending assignments. Great work!'
                  : tab === 'overdue'
                    ? 'No overdue assignments. Keep it up!'
                    : 'No assignments in this category yet.'
            }
          />
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={closeModal}
        size="lg"
        title={detail?.title || 'Assignment'}
        description={
          detail
            ? `${detail.subject?.name || ''}${detail.subject?.code ? ` (${detail.subject.code})` : ''}`
            : 'Loading assignment details...'
        }
        footer={
          detail ? (
            isGraded ? (
              <Button variant="secondary" onClick={closeModal}>
                Close
              </Button>
            ) : (
              <>
                <Button variant="secondary" onClick={closeModal} disabled={saving}>
                  Cancel
                </Button>
                {canSubmit && (
                  <Button
                    type="submit"
                    form="student-submission-form"
                    loading={saving}
                    icon={mySubmission ? RefreshCw : Send}
                  >
                    {mySubmission ? 'Update submission' : 'Submit assignment'}
                  </Button>
                )}
              </>
            )
          ) : null
        }
      >
        {detailLoading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-12 text-slate-500">
            <Spinner />
            <p className="text-sm">Loading assignment...</p>
          </div>
        ) : detail ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="info">{detail.maxMarks} marks</Badge>
              <Badge variant={detail.isActive ? 'success' : 'neutral'}>
                {detail.isActive ? 'Submissions open' : 'Submissions closed'}
              </Badge>
              {mySubmission && (
                <Badge
                  variant={SUBMISSION_STATUS_META[mySubmission.status]?.variant || 'neutral'}
                  dot
                >
                  {SUBMISSION_STATUS_META[mySubmission.status]?.label || mySubmission.status}
                </Badge>
              )}
            </div>

            <div className="grid gap-3 rounded-xl bg-slate-50 px-4 py-3.5 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Due date</p>
                <p className="mt-1 font-medium text-slate-800">
                  {formatDateTime(detail.dueDate)}
                </p>
                <p
                  className={`mt-0.5 text-xs ${
                    daysUntil(detail.dueDate) < 0 ? 'text-rose-600' : 'text-slate-500'
                  }`}
                >
                  {relativeDue(detail.dueDate)}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Faculty</p>
                <p className="mt-1 font-medium text-slate-800">
                  {detail.teacher?.user?.name || '—'}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {detail.teacher?.designation || detail.teacher?.user?.email || ''}
                </p>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-slate-900">Description</h4>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                {detail.description}
              </p>
            </div>

            {detail.attachmentUrl && (
              <a
                href={detail.attachmentUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-indigo-600 transition-colors hover:bg-indigo-50"
              >
                <Link2 className="h-4 w-4" /> Reference attachment
              </a>
            )}

            {isGraded ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="flex items-center gap-2 text-sm font-semibold text-emerald-800">
                    <Award className="h-4 w-4" /> Grade published
                  </p>
                  <p className="text-lg font-bold text-emerald-700">
                    {mySubmission.marksAwarded}
                    <span className="text-sm font-medium text-emerald-600">
                      {' '}
                      / {detail.maxMarks}
                    </span>
                  </p>
                </div>
                {mySubmission.feedback && (
                  <div className="mt-3 rounded-lg bg-white/80 px-3.5 py-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Faculty feedback
                    </p>
                    <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                      {mySubmission.feedback}
                    </p>
                  </div>
                )}
                <div className="mt-4 space-y-3 border-t border-emerald-200/70 pt-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Your submission
                    </p>
                    <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                      {mySubmission.content}
                    </p>
                  </div>
                  {mySubmission.fileUrl && (
                    <a
                      href={mySubmission.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 text-sm font-medium text-indigo-600 hover:text-indigo-700"
                    >
                      <Link2 className="h-4 w-4" /> View submitted file
                    </a>
                  )}
                  <p className="text-xs text-slate-500">
                    Submitted {formatDateTime(mySubmission.submittedAt)}
                    {mySubmission.gradedAt
                      ? ` · Graded ${formatDateTime(mySubmission.gradedAt)}`
                      : ''}
                  </p>
                </div>
              </div>
            ) : canSubmit ? (
              <form id="student-submission-form" onSubmit={handleSubmit} className="space-y-4">
                {mySubmission && (
                  <div className="flex items-start gap-2 rounded-lg bg-sky-50 px-3.5 py-2.5 text-xs leading-relaxed text-sky-700">
                    <RefreshCw className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    You already submitted this assignment on{' '}
                    {formatDateTime(mySubmission.submittedAt)}. You can update your submission until
                    it is graded.
                  </div>
                )}
                {isLateNow && (
                  <div className="flex items-start gap-2 rounded-lg bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-700">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    The deadline has passed. Your submission will be recorded as a late submission.
                  </div>
                )}
                <Textarea
                  label="Your answer / submission notes"
                  name="content"
                  rows={6}
                  placeholder="Write your answer, key points or a summary of your work here..."
                  value={form.content}
                  error={formErrors.content}
                  onChange={(e) => setForm((prev) => ({ ...prev, content: e.target.value }))}
                />
                <Input
                  label="Work link (optional)"
                  name="fileUrl"
                  icon={Link2}
                  placeholder="https://drive.google.com/..."
                  hint="Paste a link to your document, repository or hosted file."
                  value={form.fileUrl}
                  error={formErrors.fileUrl}
                  onChange={(e) => setForm((prev) => ({ ...prev, fileUrl: e.target.value }))}
                />
              </form>
            ) : (
              <div className="space-y-4">
                <div className="flex items-start gap-2 rounded-lg bg-slate-100 px-3.5 py-3 text-sm text-slate-600">
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  {mySubmission
                    ? 'This assignment is closed and no longer accepting submissions.'
                    : 'This assignment is closed and was not submitted before the deadline.'}
                </div>
                {mySubmission && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Your submission
                    </p>
                    <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                      {mySubmission.content}
                    </p>
                    <p className="mt-2 text-xs text-slate-500">
                      Submitted {formatDateTime(mySubmission.submittedAt)}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : null}
      </Modal>
    </div>
  );
};

const isGradedFor = (sub) => sub?.status === 'graded';

export default StudentAssignments;
