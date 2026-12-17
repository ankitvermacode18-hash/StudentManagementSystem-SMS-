import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  ClipboardList,
  CalendarClock,
  FileText,
  Clock,
  CheckCircle2,
  Users,
  Eye,
  Link2,
  X,
  AlertTriangle,
} from 'lucide-react';
import { assignmentService } from '../../services/assignmentService.js';
import { subjectService } from '../../services/subjectService.js';
import { useToast } from '../../hooks/useToast.js';
import PageHeader from '../../components/ui/PageHeader.jsx';
import { Card } from '../../components/ui/Card.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Input, { Select, Textarea } from '../../components/ui/Input.jsx';
import Modal from '../../components/ui/Modal.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import Tabs from '../../components/ui/Tabs.jsx';
import Pagination from '../../components/ui/Pagination.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import {
  formatDate,
  formatDateTime,
  relativeDue,
  toDateTimeInput,
} from '../../utils/format.js';

const PAGE_SIZE = 6;

const defaultDue = () => {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  d.setHours(23, 59, 0, 0);
  return toDateTimeInput(d);
};

const emptyForm = () => ({
  title: '',
  description: '',
  subjectId: '',
  dueDate: defaultDue(),
  maxMarks: '20',
  attachmentUrl: '',
  isActive: true,
});

const TeacherAssignments = () => {
  const toast = useToast();
  const [assignments, setAssignments] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tableLoading, setTableLoading] = useState(false);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [subjects, setSubjects] = useState([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadedOnce = useRef(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const load = useCallback(
    async (initial = false) => {
      if (initial) setLoading(true);
      else setTableLoading(true);
      setError('');
      try {
        const params = { page, limit: PAGE_SIZE };
        if (tab !== 'all') params.status = tab;
        if (search) params.search = search;
        const res = await assignmentService.list(params);
        setAssignments(res.data);
        setMeta(res.meta);
      } catch (err) {
        setError(err.message || 'Unable to load assignments');
      } finally {
        setLoading(false);
        setTableLoading(false);
      }
    },
    [page, tab, search]
  );

  useEffect(() => {
    load(!loadedOnce.current);
    loadedOnce.current = true;
  }, [load]);

  useEffect(() => {
    let active = true;
    subjectService
      .list({ limit: 100 })
      .then((res) => {
        if (active) setSubjects(res.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const changeTab = (nextTab) => {
    setTab(nextTab);
    setPage(1);
  };

  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptyForm(), subjectId: subjects[0]?._id || '' });
    setFormErrors({});
    setModalOpen(true);
  };

  const openEdit = (assignment) => {
    setEditing(assignment);
    setForm({
      title: assignment.title || '',
      description: assignment.description || '',
      subjectId: assignment.subject?._id || '',
      dueDate: toDateTimeInput(assignment.dueDate),
      maxMarks: String(assignment.maxMarks ?? 20),
      attachmentUrl: assignment.attachmentUrl || '',
      isActive: Boolean(assignment.isActive),
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
  };

  const updateField = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    setFormErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const validate = () => {
    const errors = {};
    const title = form.title.trim();
    const description = form.description.trim();
    const maxMarks = Number(form.maxMarks);

    if (!title) errors.title = 'Title is required';
    else if (title.length > 150) errors.title = 'Title cannot exceed 150 characters';
    if (!description) errors.description = 'Description is required';
    else if (description.length > 2000) errors.description = 'Description cannot exceed 2000 characters';
    if (!editing && !form.subjectId) errors.subjectId = 'Select a subject';

    if (!form.dueDate) {
      errors.dueDate = 'Due date is required';
    } else {
      const changed = !editing || toDateTimeInput(new Date(editing.dueDate)) !== form.dueDate;
      if (changed && new Date(form.dueDate) <= new Date()) {
        errors.dueDate = 'Due date must be in the future';
      }
    }

    if (!Number.isFinite(maxMarks) || maxMarks < 1 || maxMarks > 100) {
      errors.maxMarks = 'Max marks must be between 1 and 100';
    }
    if (form.attachmentUrl.trim().length > 500) {
      errors.attachmentUrl = 'Attachment URL cannot exceed 500 characters';
    }
    return errors;
  };

  const handleSave = async (event) => {
    event.preventDefault();
    const errors = validate();
    setFormErrors(errors);
    if (Object.keys(errors).length) return;

    setSaving(true);
    try {
      let res;
      if (editing) {
        const payload = {
          title: form.title.trim(),
          description: form.description.trim(),
          maxMarks: Number(form.maxMarks),
          attachmentUrl: form.attachmentUrl.trim(),
          isActive: form.isActive,
        };
        if (toDateTimeInput(new Date(editing.dueDate)) !== form.dueDate) {
          payload.dueDate = new Date(form.dueDate).toISOString();
        }
        res = await assignmentService.update(editing._id, payload);
      } else {
        const payload = {
          title: form.title.trim(),
          description: form.description.trim(),
          subjectId: form.subjectId,
          dueDate: new Date(form.dueDate).toISOString(),
          maxMarks: Number(form.maxMarks),
        };
        if (form.attachmentUrl.trim()) payload.attachmentUrl = form.attachmentUrl.trim();
        res = await assignmentService.create(payload);
      }
      toast.success(res.message || (editing ? 'Assignment updated' : 'Assignment created'));
      setModalOpen(false);
      if (!editing && page !== 1) {
        setPage(1);
      } else {
        await load();
      }
    } catch (err) {
      if (err.errors?.length) {
        const fieldErrors = {};
        err.errors.forEach((e) => {
          fieldErrors[e.field] = e.message;
        });
        setFormErrors(fieldErrors);
      }
      toast.error(err.message || 'Unable to save assignment');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await assignmentService.remove(deleteTarget._id);
      toast.success(res.message || 'Assignment deleted');
      setDeleteTarget(null);
      if (assignments.length === 1 && page > 1) {
        setPage((prev) => prev - 1);
      } else {
        await load();
      }
    } catch (err) {
      toast.error(err.message || 'Unable to delete assignment');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-80" />
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Skeleton className="h-10 w-64 rounded-xl" />
          <Skeleton className="h-10 w-full rounded-lg sm:w-64" />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <Card key={i} className="p-6">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="mt-3 h-4 w-full" />
              <Skeleton className="mt-2 h-4 w-2/3" />
              <Skeleton className="mt-5 h-9 w-full" />
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error && !assignments.length) {
    return (
      <Card>
        <ErrorState message={error} onRetry={() => load(true)} />
      </Card>
    );
  }

  const now = new Date();
  const hasFilters = Boolean(search);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assignments"
        description="Create assignments for your subjects, track submissions and grade student work."
      >
        <Button icon={Plus} onClick={openCreate} disabled={!subjects.length}>
          New assignment
        </Button>
      </PageHeader>

      {!subjects.length && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          You have no subjects assigned yet. Assignments can only be created for your own subjects.
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          tabs={[
            { key: 'all', label: 'All' },
            { key: 'active', label: 'Active' },
            { key: 'closed', label: 'Closed' },
          ]}
          value={tab}
          onChange={changeTab}
        />
        <div className="flex items-center gap-3">
          {tableLoading && (
            <span className="text-xs text-slate-400">Updating...</span>
          )}
          <Input
            icon={Search}
            placeholder="Search by title or description..."
            className="w-full sm:w-72"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
      </div>

      {error && (
        <p className="rounded-lg bg-rose-50 px-3.5 py-2.5 text-sm text-rose-600">{error}</p>
      )}

      {assignments.length ? (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            {assignments.map((assignment) => {
              const isOpen = assignment.isActive && new Date(assignment.dueDate) >= now;
              const pendingGrading = (assignment.submissionCount || 0) - (assignment.gradedCount || 0);
              return (
                <Card key={assignment._id} className="flex flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="info">{assignment.subject?.code || 'Subject'}</Badge>
                      <Badge variant={isOpen ? 'success' : 'neutral'} dot>
                        {isOpen ? 'Active' : 'Closed'}
                      </Badge>
                      {assignment.lateCount > 0 && (
                        <Badge variant="warning">{assignment.lateCount} late</Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(assignment)}
                        className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
                        title="Edit assignment"
                        aria-label={`Edit ${assignment.title}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(assignment)}
                        className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600"
                        title="Delete assignment"
                        aria-label={`Delete ${assignment.title}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <h3 className="mt-3 text-base font-semibold text-slate-900">{assignment.title}</h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {assignment.subject?.name} · Semester {assignment.semester}
                  </p>
                  <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-slate-600">
                    {assignment.description}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarClock className="h-3.5 w-3.5" />
                      Due {formatDateTime(assignment.dueDate)}
                    </span>
                    {isOpen && (
                      <span className="font-medium text-slate-600">
                        {relativeDue(assignment.dueDate)}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1.5">
                      <FileText className="h-3.5 w-3.5" />
                      {assignment.maxMarks} marks
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2.5">
                    <div className="rounded-xl bg-slate-50 px-3 py-2.5">
                      <p className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                        <Users className="h-3.5 w-3.5" /> Submissions
                      </p>
                      <p className="mt-1 text-lg font-bold text-slate-900">
                        {assignment.submissionCount || 0}
                      </p>
                    </div>
                    <div className="rounded-xl bg-emerald-50/70 px-3 py-2.5">
                      <p className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Graded
                      </p>
                      <p className="mt-1 text-lg font-bold text-slate-900">
                        {assignment.gradedCount || 0}
                      </p>
                    </div>
                    <div
                      className={`rounded-xl px-3 py-2.5 ${
                        pendingGrading > 0 ? 'bg-amber-50/80' : 'bg-slate-50'
                      }`}
                    >
                      <p
                        className={`flex items-center gap-1.5 text-[11px] font-medium ${
                          pendingGrading > 0 ? 'text-amber-700' : 'text-slate-500'
                        }`}
                      >
                        <Clock className="h-3.5 w-3.5" /> To grade
                      </p>
                      <p className="mt-1 text-lg font-bold text-slate-900">
                        {Math.max(pendingGrading, 0)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
                    <span className="text-xs text-slate-400">
                      Created {formatDate(assignment.createdAt)}
                    </span>
                    <Link
                      to={`/teacher/assignments/${assignment._id}/submissions`}
                      className="inline-flex items-center gap-2 rounded-lg bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100"
                    >
                      <Eye className="h-4 w-4" />
                      View submissions
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>

          {meta && (
            <Card>
              <Pagination meta={meta} onPageChange={setPage} />
            </Card>
          )}
        </>
      ) : (
        <Card>
          <EmptyState
            icon={ClipboardList}
            title={
              hasFilters
                ? 'No assignments match your search'
                : tab === 'active'
                  ? 'No active assignments'
                  : tab === 'closed'
                    ? 'No closed assignments'
                    : 'No assignments yet'
            }
            description={
              hasFilters
                ? 'Try a different search term or clear the search.'
                : 'Create your first assignment so students can start submitting their work.'
            }
            action={
              hasFilters ? (
                <Button
                  variant="secondary"
                  icon={X}
                  onClick={() => {
                    setSearchInput('');
                    setSearch('');
                    setPage(1);
                  }}
                >
                  Clear search
                </Button>
              ) : (
                <Button icon={Plus} onClick={openCreate} disabled={!subjects.length}>
                  New assignment
                </Button>
              )
            }
          />
        </Card>
      )}

      <Modal
        open={modalOpen}
        onClose={closeModal}
        size="lg"
        title={editing ? 'Edit assignment' : 'New assignment'}
        description={
          editing
            ? 'Update assignment details. Existing submissions are not affected.'
            : 'Publish a new assignment to all students in the subject’s class.'
        }
        footer={
          <>
            <Button variant="secondary" onClick={closeModal} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="assignment-form" loading={saving}>
              {editing ? 'Save changes' : 'Create assignment'}
            </Button>
          </>
        }
      >
        <form id="assignment-form" onSubmit={handleSave} className="space-y-4" noValidate>
          <Input
            label="Title"
            name="title"
            placeholder="e.g. Normalization Worksheet"
            value={form.title}
            error={formErrors.title}
            onChange={updateField('title')}
          />

          <Textarea
            label="Description"
            name="description"
            rows={5}
            placeholder="Explain what students need to do, deliverables and evaluation criteria..."
            value={form.description}
            error={formErrors.description}
            hint={`${form.description.length}/2000 characters`}
            onChange={updateField('description')}
          />

          {editing ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Subject"
                value={
                  editing.subject
                    ? `${editing.subject.name} (${editing.subject.code})`
                    : 'Subject'
                }
                readOnly
                hint="The subject of an assignment cannot be changed."
              />
              <Select
                label="Submission status"
                name="isActive"
                value={form.isActive ? 'active' : 'closed'}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, isActive: e.target.value === 'active' }))
                }
              >
                <option value="active">Active — accepting submissions</option>
                <option value="closed">Closed — no longer accepting submissions</option>
              </Select>
            </div>
          ) : (
            <Select
              label="Subject"
              name="subjectId"
              value={form.subjectId}
              error={formErrors.subjectId}
              onChange={updateField('subjectId')}
            >
              <option value="">Select a subject</option>
              {subjects.map((subject) => (
                <option key={subject._id} value={subject._id}>
                  {subject.name} ({subject.code}) · Sem {subject.semester} · {subject.department}
                </option>
              ))}
            </Select>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Due date & time"
              name="dueDate"
              type="datetime-local"
              value={form.dueDate}
              error={formErrors.dueDate}
              hint={editing ? 'Only change this if you need to extend the deadline (must be in the future).' : 'Must be in the future.'}
              onChange={updateField('dueDate')}
            />
            <Input
              label="Maximum marks"
              name="maxMarks"
              type="number"
              min="1"
              max="100"
              value={form.maxMarks}
              error={formErrors.maxMarks}
              onChange={updateField('maxMarks')}
            />
          </div>

          <Input
            label="Attachment / reference link (optional)"
            name="attachmentUrl"
            icon={Link2}
            placeholder="https://..."
            value={form.attachmentUrl}
            error={formErrors.attachmentUrl}
            onChange={updateField('attachmentUrl')}
          />
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => (deleting ? null : setDeleteTarget(null))}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete assignment"
        message={`Are you sure you want to delete "${deleteTarget?.title || 'this assignment'}"? All submissions for this assignment (${deleteTarget?.submissionCount || 0} recorded) will be permanently deleted along with it. This action cannot be undone.`}
        confirmLabel="Delete assignment"
      />
    </div>
  );
};

export default TeacherAssignments;
