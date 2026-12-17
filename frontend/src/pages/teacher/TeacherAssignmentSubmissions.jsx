import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Users,
  Send,
  Clock,
  CheckCircle2,
  UserX,
  Search,
  Award,
  Link2,
  CalendarClock,
  FileText,
  ClipboardList,
  X,
  AlertTriangle,
} from 'lucide-react';
import { submissionService } from '../../services/submissionService.js';
import { useToast } from '../../hooks/useToast.js';
import { Card, CardHeader } from '../../components/ui/Card.jsx';
import StatCard from '../../components/dashboard/StatCard.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Avatar from '../../components/ui/Avatar.jsx';
import Button from '../../components/ui/Button.jsx';
import Input, { Textarea } from '../../components/ui/Input.jsx';
import Modal from '../../components/ui/Modal.jsx';
import Tabs from '../../components/ui/Tabs.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { formatDate, formatDateTime, relativeDue } from '../../utils/format.js';
import { SUBMISSION_STATUS_META } from '../../utils/constants.js';

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Not submitted' },
  { key: 'submitted', label: 'Submitted' },
  { key: 'late', label: 'Late' },
  { key: 'graded', label: 'Graded' },
];

const TeacherAssignmentSubmissions = () => {
  const { id } = useParams();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');

  const [gradeRow, setGradeRow] = useState(null);
  const [gradeForm, setGradeForm] = useState({ marksAwarded: '', feedback: '' });
  const [gradeErrors, setGradeErrors] = useState({});
  const [gradeSaving, setGradeSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await submissionService.byAssignment(id);
      setData(res.data);
    } catch (err) {
      setError(err.message || 'Unable to load submissions');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const enrichedRows = useMemo(() => {
    if (!data) return [];
    return data.rows.map((row) => ({
      ...row,
      uiStatus: row.submission ? row.submission.status : 'pending',
    }));
  }, [data]);

  const counts = useMemo(() => {
    const base = { all: enrichedRows.length, pending: 0, submitted: 0, late: 0, graded: 0 };
    enrichedRows.forEach((row) => {
      base[row.uiStatus] += 1;
    });
    return base;
  }, [enrichedRows]);

  const visibleRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    return enrichedRows.filter((row) => {
      if (tab !== 'all' && row.uiStatus !== tab) return false;
      if (!query) return true;
      return (
        row.student.name.toLowerCase().includes(query) ||
        row.student.email.toLowerCase().includes(query) ||
        row.student.enrollmentNo.toLowerCase().includes(query)
      );
    });
  }, [enrichedRows, tab, search]);

  const openGrade = (row) => {
    setGradeRow(row);
    setGradeForm({
      marksAwarded:
        row.submission?.marksAwarded !== undefined && row.submission?.marksAwarded !== null
          ? String(row.submission.marksAwarded)
          : '',
      feedback: row.submission?.feedback || '',
    });
    setGradeErrors({});
  };

  const closeGrade = () => {
    if (gradeSaving) return;
    setGradeRow(null);
  };

  const handleGrade = async (event) => {
    event.preventDefault();
    if (!gradeRow?.submission) return;
    const errors = {};
    const maxMarks = data.assignment.maxMarks;
    const marks = Number(gradeForm.marksAwarded);

    if (gradeForm.marksAwarded === '' || !Number.isFinite(marks)) {
      errors.marksAwarded = 'Enter the marks awarded';
    } else if (marks < 0) {
      errors.marksAwarded = 'Marks cannot be negative';
    } else if (marks > maxMarks) {
      errors.marksAwarded = `Marks cannot exceed the maximum marks (${maxMarks})`;
    }
    if (gradeForm.feedback.trim().length > 1000) {
      errors.feedback = 'Feedback cannot exceed 1000 characters';
    }
    setGradeErrors(errors);
    if (Object.keys(errors).length) return;

    setGradeSaving(true);
    try {
      const payload = { marksAwarded: marks };
      if (gradeForm.feedback.trim()) payload.feedback = gradeForm.feedback.trim();
      const res = await submissionService.grade(gradeRow.submission._id, payload);
      toast.success(res.message || 'Submission graded successfully');
      setGradeRow(null);
      await load();
    } catch (err) {
      if (err.errors?.length) {
        const fieldErrors = {};
        err.errors.forEach((e) => {
          fieldErrors[e.field] = e.message;
        });
        setGradeErrors(fieldErrors);
      }
      toast.error(err.message || 'Unable to grade submission');
    } finally {
      setGradeSaving(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-5 w-40" />
        <Card className="p-6">
          <Skeleton className="h-6 w-72" />
          <Skeleton className="mt-3 h-4 w-2/3" />
          <Skeleton className="mt-4 h-5 w-56" />
        </Card>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <StatCard key={i} loading />
          ))}
        </div>
        <Card className="p-6">
          <div className="space-y-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        </Card>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="space-y-4">
        <Link
          to="/teacher/assignments"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800"
        >
          <ArrowLeft className="h-4 w-4" /> Back to assignments
        </Link>
        <Card>
          <ErrorState message={error} onRetry={load} />
        </Card>
      </div>
    );
  }

  const { assignment, stats } = data;
  const now = new Date();
  const isOpen = assignment.isActive && new Date(assignment.dueDate) >= now;
  const tabList = TABS.map((t) => ({ ...t, count: counts[t.key] }));

  return (
    <div className="space-y-6">
      <Link
        to="/teacher/assignments"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-slate-800"
      >
        <ArrowLeft className="h-4 w-4" /> Back to assignments
      </Link>

      <Card className="p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="info">
                {assignment.subject?.code || 'Subject'}
                {assignment.subject?.name ? ` · ${assignment.subject.name}` : ''}
              </Badge>
              <Badge variant={isOpen ? 'success' : 'neutral'} dot>
                {isOpen ? 'Active' : 'Closed'}
              </Badge>
              <Badge variant="neutral">{assignment.maxMarks} marks</Badge>
            </div>
            <h1 className="mt-3 text-xl font-bold tracking-tight text-slate-900">
              {assignment.title}
            </h1>
            <p className="mt-2 max-w-3xl whitespace-pre-line text-sm leading-relaxed text-slate-600">
              {assignment.description}
            </p>
            {assignment.attachmentUrl && (
              <a
                href={assignment.attachmentUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-indigo-600 hover:text-indigo-700"
              >
                <Link2 className="h-4 w-4" /> Reference attachment
              </a>
            )}
          </div>
          <div className="shrink-0 rounded-xl bg-slate-50 px-4 py-3.5 text-sm">
            <p className="flex items-center gap-2 font-medium text-slate-800">
              <CalendarClock className="h-4 w-4 text-slate-400" />
              Due {formatDateTime(assignment.dueDate)}
            </p>
            <p
              className={`mt-1 pl-6 text-xs ${
                new Date(assignment.dueDate) < now ? 'text-rose-600' : 'text-slate-500'
              }`}
            >
              {relativeDue(assignment.dueDate)} · {assignment.department} · Sem{' '}
              {assignment.semester}
            </p>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="On-time submissions"
          value={stats.submitted}
          hint="Submitted before the deadline"
          icon={Send}
          tone="sky"
        />
        <StatCard
          label="Late submissions"
          value={stats.late}
          hint="Submitted after the deadline"
          icon={Clock}
          tone={stats.late > 0 ? 'amber' : 'slate'}
        />
        <StatCard
          label="Graded"
          value={stats.graded}
          hint={`${stats.graded} of ${stats.total - stats.pending} submitted`}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label="Not submitted"
          value={stats.pending}
          hint={stats.pending > 0 ? 'Students yet to submit' : 'Everyone has submitted'}
          icon={UserX}
          tone={stats.pending > 0 ? 'rose' : 'emerald'}
        />
      </div>

      <Card>
        <CardHeader
          title="Student submissions"
          subtitle="Review each student's work and award marks with feedback."
          icon={ClipboardList}
        />

        <div className="flex flex-col gap-4 px-5 pt-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <Tabs tabs={tabList} value={tab} onChange={setTab} />
          <Input
            icon={Search}
            placeholder="Search students..."
            className="w-full lg:w-64"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {visibleRows.length ? (
          <div className="mt-4 overflow-x-auto border-t border-slate-100 scrollbar-thin">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60 text-xs uppercase tracking-wide text-slate-400">
                  <th className="px-5 py-3 font-semibold sm:px-6">Student</th>
                  <th className="px-3 py-3 font-semibold">Submitted at</th>
                  <th className="px-3 py-3 font-semibold">Status</th>
                  <th className="px-3 py-3 font-semibold">Marks</th>
                  <th className="px-5 py-3 text-right font-semibold sm:px-6">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {visibleRows.map((row) => {
                  const sub = row.submission;
                  const statusMeta = sub
                    ? SUBMISSION_STATUS_META[sub.status] || { label: sub.status, variant: 'neutral' }
                    : { label: 'Not submitted', variant: 'neutral' };
                  return (
                    <tr key={row.student._id} className="transition-colors hover:bg-slate-50/60">
                      <td className="px-5 py-3.5 sm:px-6">
                        <div className="flex items-center gap-3">
                          <Avatar name={row.student.name} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-slate-800">
                              {row.student.name}
                            </p>
                            <p className="truncate text-xs text-slate-400">
                              {row.student.enrollmentNo} · Section {row.student.section}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3.5 text-slate-600">
                        {sub ? (
                          <>
                            <p>{formatDate(sub.submittedAt)}</p>
                            <p className="text-xs text-slate-400">
                              {new Date(sub.submittedAt).toLocaleTimeString('en-IN', {
                                hour: 'numeric',
                                minute: '2-digit',
                              })}
                            </p>
                          </>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-3 py-3.5">
                        <Badge variant={statusMeta.variant} dot>
                          {statusMeta.label}
                        </Badge>
                      </td>
                      <td className="px-3 py-3.5">
                        {sub?.status === 'graded' ? (
                          <span className="font-semibold text-slate-800">
                            {sub.marksAwarded}
                            <span className="font-normal text-slate-400">
                              {' '}
                              / {assignment.maxMarks}
                            </span>
                          </span>
                        ) : (
                          <span className="text-slate-400">Not graded</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right sm:px-6">
                        {sub ? (
                          <Button
                            size="sm"
                            variant={sub.status === 'graded' ? 'secondary' : 'soft-primary'}
                            icon={Award}
                            onClick={() => openGrade(row)}
                          >
                            {sub.status === 'graded' ? 'Update grade' : 'Grade'}
                          </Button>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                            <AlertTriangle className="h-3.5 w-3.5" /> Awaiting submission
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={Users}
            title={search ? 'No students match your search' : 'Nothing to show here'}
            description={
              search
                ? 'Try a different name, email or enrollment number.'
                : tab === 'pending'
                  ? 'Every student has submitted this assignment.'
                  : 'No submissions in this category yet.'
            }
            action={
              search ? (
                <Button variant="secondary" icon={X} onClick={() => setSearch('')}>
                  Clear search
                </Button>
              ) : null
            }
          />
        )}
      </Card>

      <Modal
        open={Boolean(gradeRow)}
        onClose={closeGrade}
        size="lg"
        title={gradeRow?.submission?.status === 'graded' ? 'Update grade' : 'Grade submission'}
        description={
          gradeRow
            ? `${gradeRow.student.name} · ${gradeRow.student.enrollmentNo} · ${assignment.title}`
            : ''
        }
        footer={
          <>
            <Button variant="secondary" onClick={closeGrade} disabled={gradeSaving}>
              Cancel
            </Button>
            <Button type="submit" form="grade-form" loading={gradeSaving} icon={Award}>
              {gradeRow?.submission?.status === 'graded' ? 'Update grade' : 'Save grade'}
            </Button>
          </>
        }
      >
        {gradeRow?.submission && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              {(() => {
                const meta = SUBMISSION_STATUS_META[gradeRow.submission.status] || {
                  label: gradeRow.submission.status,
                  variant: 'neutral',
                };
                return (
                  <Badge variant={meta.variant} dot>
                    {meta.label}
                  </Badge>
                );
              })()}
              <Badge variant="neutral">
                <CalendarClock className="h-3.5 w-3.5" />
                Submitted {formatDateTime(gradeRow.submission.submittedAt)}
              </Badge>
              <Badge variant="neutral">
                <FileText className="h-3.5 w-3.5" /> Max {assignment.maxMarks} marks
              </Badge>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Student’s submission
              </p>
              <p className="mt-2 max-h-56 overflow-y-auto whitespace-pre-line text-sm leading-relaxed text-slate-700 scrollbar-thin">
                {gradeRow.submission.content}
              </p>
              {gradeRow.submission.fileUrl && (
                <a
                  href={gradeRow.submission.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-indigo-600 hover:text-indigo-700"
                >
                  <Link2 className="h-4 w-4" /> View submitted file
                </a>
              )}
            </div>

            <form id="grade-form" onSubmit={handleGrade} className="space-y-4" noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label={`Marks awarded (out of ${assignment.maxMarks})`}
                  name="marksAwarded"
                  type="number"
                  min="0"
                  max={assignment.maxMarks}
                  step="0.5"
                  placeholder={`0 - ${assignment.maxMarks}`}
                  value={gradeForm.marksAwarded}
                  error={gradeErrors.marksAwarded}
                  onChange={(e) => {
                    setGradeForm((prev) => ({ ...prev, marksAwarded: e.target.value }));
                    setGradeErrors((prev) => ({ ...prev, marksAwarded: undefined }));
                  }}
                />
                <div className="flex items-end pb-1">
                  <p className="text-xs leading-relaxed text-slate-500">
                    Students see their marks and feedback on the assignment page as soon as you
                    save the grade.
                  </p>
                </div>
              </div>
              <Textarea
                label="Feedback (optional)"
                name="feedback"
                rows={4}
                placeholder="Share strengths, areas for improvement and suggestions..."
                value={gradeForm.feedback}
                error={gradeErrors.feedback}
                hint={`${gradeForm.feedback.length}/1000 characters`}
                onChange={(e) => {
                  setGradeForm((prev) => ({ ...prev, feedback: e.target.value }));
                  setGradeErrors((prev) => ({ ...prev, feedback: undefined }));
                }}
              />
            </form>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default TeacherAssignmentSubmissions;
