import { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  BookOpen,
  Layers,
  GraduationCap,
  Users,
  X,
} from 'lucide-react';
import { subjectService } from '../../services/subjectService.js';
import { useToast } from '../../hooks/useToast.js';
import PageHeader from '../../components/ui/PageHeader.jsx';
import { Card } from '../../components/ui/Card.jsx';
import StatCard from '../../components/dashboard/StatCard.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Input, { Select, Textarea } from '../../components/ui/Input.jsx';
import Modal from '../../components/ui/Modal.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { DEPARTMENTS, SEMESTER_OPTIONS } from '../../utils/constants.js';

const CODE_REGEX = /^[A-Z0-9-]{3,15}$/;

const emptyForm = () => ({
  name: '',
  code: '',
  department: 'CSE',
  semester: '5',
  credits: '3',
  description: '',
});

const TeacherSubjects = () => {
  const toast = useToast();
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await subjectService.list({ limit: 100 });
      setSubjects(res.data);
    } catch (err) {
      setError(err.message || 'Unable to load subjects');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setFormErrors({});
    setModalOpen(true);
  };

  const openEdit = (subject) => {
    setEditing(subject);
    setForm({
      name: subject.name || '',
      code: subject.code || '',
      department: subject.department || 'CSE',
      semester: String(subject.semester || 1),
      credits: String(subject.credits ?? 3),
      description: subject.description || '',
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
    const name = form.name.trim();
    const code = form.code.trim().toUpperCase();
    const credits = Number(form.credits);

    if (name.length < 2 || name.length > 120) errors.name = 'Name must be 2-120 characters';
    if (!CODE_REGEX.test(code)) errors.code = 'Code must be 3-15 letters, numbers or hyphens (e.g. CSE507)';
    if (!Number.isInteger(credits) || credits < 1 || credits > 6) {
      errors.credits = 'Credits must be a whole number between 1 and 6';
    }
    if (form.description.trim().length > 300) {
      errors.description = 'Description cannot exceed 300 characters';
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
      const payload = {
        name: form.name.trim(),
        code: form.code.trim().toUpperCase(),
        department: form.department,
        semester: Number(form.semester),
        credits: Number(form.credits),
        description: form.description.trim(),
      };
      const res = editing
        ? await subjectService.update(editing._id, payload)
        : await subjectService.create(payload);
      toast.success(res.message || (editing ? 'Subject updated' : 'Subject created'));
      setModalOpen(false);
      await load();
    } catch (err) {
      if (err.errors?.length) {
        const fieldErrors = {};
        err.errors.forEach((e) => {
          fieldErrors[e.field] = e.message;
        });
        setFormErrors(fieldErrors);
      }
      toast.error(err.message || 'Unable to save subject');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await subjectService.remove(deleteTarget._id);
      toast.success(res.message || 'Subject deleted');
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error(err.message || 'Unable to delete subject');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-7 w-36" />
          <Skeleton className="h-4 w-80" />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <StatCard key={i} loading />
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Card key={i} className="p-5">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="mt-3 h-5 w-3/4" />
              <Skeleton className="mt-2 h-4 w-full" />
              <Skeleton className="mt-5 h-9 w-full" />
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <ErrorState message={error} onRetry={load} />
      </Card>
    );
  }

  const totalCredits = subjects.reduce((sum, s) => sum + s.credits, 0);
  const semestersCovered = new Set(subjects.map((s) => s.semester)).size;
  const classesCount = new Set(subjects.map((s) => `${s.department}-${s.semester}`)).size;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Subjects"
        description="Manage the subjects assigned to you — update details or add a new subject to teach."
      >
        <Button icon={Plus} onClick={openCreate}>
          Add subject
        </Button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="My subjects"
          value={subjects.length}
          hint="Assigned to you this year"
          icon={BookOpen}
          tone="indigo"
        />
        <StatCard
          label="Total credits"
          value={totalCredits}
          hint="Across all your subjects"
          icon={Layers}
          tone="sky"
        />
        <StatCard
          label="Classes covered"
          value={classesCount}
          hint={`${semestersCovered} semester${semestersCovered === 1 ? '' : 's'} · ${subjects.length} subject${subjects.length === 1 ? '' : 's'}`}
          icon={Users}
          tone="violet"
        />
      </div>

      {subjects.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {subjects.map((subject) => (
            <Card key={subject._id} className="flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="info">{subject.code}</Badge>
                  <Badge variant="neutral">{subject.credits} credits</Badge>
                </div>
                <Badge variant="violet">
                  <GraduationCap className="h-3.5 w-3.5" /> Sem {subject.semester}
                </Badge>
              </div>

              <h3 className="mt-3 text-base font-semibold text-slate-900">{subject.name}</h3>
              <p className="mt-1 text-xs text-slate-400">
                {subject.department} · Semester {subject.semester}
              </p>
              {subject.description ? (
                <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-slate-600">
                  {subject.description}
                </p>
              ) : (
                <p className="mt-2.5 text-sm italic text-slate-400">No description added.</p>
              )}

              <div className="mt-auto pt-5">
                <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
                  <span className="text-xs text-slate-400">
                    {subject.department} · Sem {subject.semester}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Button variant="secondary" size="sm" icon={Pencil} onClick={() => openEdit(subject)}>
                      Edit
                    </Button>
                    <Button
                      variant="danger-soft"
                      size="sm"
                      icon={Trash2}
                      onClick={() => setDeleteTarget(subject)}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <EmptyState
            icon={BookOpen}
            title="No subjects yet"
            description="Add a subject to start managing attendance, assignments and results for your class."
            action={
              <Button icon={Plus} onClick={openCreate}>
                Add subject
              </Button>
            }
          />
        </Card>
      )}

      <Modal
        open={modalOpen}
        onClose={closeModal}
        size="lg"
        title={editing ? 'Edit subject' : 'Add subject'}
        description={
          editing
            ? 'Update the subject details. Changes apply to attendance, assignments and results.'
            : 'Create a new subject. You will be assigned as the faculty for this subject.'
        }
        footer={
          <>
            <Button variant="secondary" onClick={closeModal} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="subject-form" loading={saving}>
              {editing ? 'Save changes' : 'Create subject'}
            </Button>
          </>
        }
      >
        <form id="subject-form" onSubmit={handleSave} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Subject name"
              name="name"
              placeholder="e.g. Compiler Design"
              value={form.name}
              error={formErrors.name}
              onChange={updateField('name')}
            />
            <Input
              label="Subject code"
              name="code"
              placeholder="e.g. CSE507"
              hint="3-15 letters, numbers or hyphens. Saved in uppercase."
              value={form.code}
              error={formErrors.code}
              onChange={updateField('code')}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Select
              label="Department"
              name="department"
              value={form.department}
              error={formErrors.department}
              onChange={updateField('department')}
            >
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </Select>
            <Select
              label="Semester"
              name="semester"
              value={form.semester}
              error={formErrors.semester}
              onChange={updateField('semester')}
            >
              {SEMESTER_OPTIONS.map((s) => (
                <option key={s.value} value={String(s.value)}>
                  {s.label}
                </option>
              ))}
            </Select>
            <Input
              label="Credits"
              name="credits"
              type="number"
              min="1"
              max="6"
              value={form.credits}
              error={formErrors.credits}
              onChange={updateField('credits')}
            />
          </div>

          <Textarea
            label="Description (optional)"
            name="description"
            rows={3}
            placeholder="Brief summary of the syllabus or focus areas..."
            value={form.description}
            error={formErrors.description}
            hint={`${form.description.length}/300 characters`}
            onChange={updateField('description')}
          />
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => (deleting ? null : setDeleteTarget(null))}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete subject"
        message={`Are you sure you want to delete ${deleteTarget?.name || 'this subject'} (${deleteTarget?.code || ''})? A subject can only be deleted if it has no attendance, results or assignments linked to it.`}
        confirmLabel="Delete subject"
      />
    </div>
  );
};

export default TeacherSubjects;
