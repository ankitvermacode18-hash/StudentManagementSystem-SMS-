import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  UserPlus,
  Search,
  Pencil,
  Trash2,
  Eye,
  Users,
  X,
  Filter,
  Mail,
  Hash,
  Phone,
  CalendarRange,
} from 'lucide-react';
import { studentService } from '../../services/studentService.js';
import { useToast } from '../../hooks/useToast.js';
import PageHeader from '../../components/ui/PageHeader.jsx';
import { Card } from '../../components/ui/Card.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Avatar from '../../components/ui/Avatar.jsx';
import Input, { Select } from '../../components/ui/Input.jsx';
import Modal from '../../components/ui/Modal.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import Pagination from '../../components/ui/Pagination.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { DEPARTMENTS, SECTIONS, SEMESTER_OPTIONS } from '../../utils/constants.js';

const PAGE_SIZE = 8;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[0-9+\-\s()]{7,15}$/;
const ENROLLMENT_REGEX = /^[A-Z0-9-]{4,20}$/;
const BATCH_REGEX = /^\d{4}-\d{4}$/;

const defaultBatch = () => {
  const year = new Date().getFullYear();
  return `${year}-${year + 4}`;
};

const emptyForm = () => ({
  name: '',
  email: '',
  password: '',
  enrollmentNo: '',
  department: 'CSE',
  semester: '5',
  section: 'A',
  batch: defaultBatch(),
  phone: '',
});

const TeacherStudents = () => {
  const toast = useToast();
  const [students, setStudents] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tableLoading, setTableLoading] = useState(false);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    search: '',
    department: '',
    semester: '',
    section: '',
    page: 1,
  });
  const [searchInput, setSearchInput] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setFilters((prev) => {
        if (prev.search === searchInput.trim()) return prev;
        return { ...prev, search: searchInput.trim(), page: 1 };
      });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const load = useCallback(async (currentFilters, initial = false) => {
    if (initial) setLoading(true);
    else setTableLoading(true);
    setError('');
    try {
      const params = { page: currentFilters.page, limit: PAGE_SIZE };
      if (currentFilters.search) params.search = currentFilters.search;
      if (currentFilters.department) params.department = currentFilters.department;
      if (currentFilters.semester) params.semester = currentFilters.semester;
      if (currentFilters.section) params.section = currentFilters.section;
      const res = await studentService.list(params);
      setStudents(res.data);
      setMeta(res.meta);
    } catch (err) {
      setError(err.message || 'Unable to load students');
    } finally {
      setLoading(false);
      setTableLoading(false);
    }
  }, []);

  const loadedOnce = useRef(false);

  useEffect(() => {
    load(filters, !loadedOnce.current);
    loadedOnce.current = true;
  }, [filters, load]);

  const hasFilters = Boolean(
    filters.search || filters.department || filters.semester || filters.section
  );

  const clearFilters = () => {
    setSearchInput('');
    setFilters({ search: '', department: '', semester: '', section: '', page: 1 });
  };

  const updateFilter = (field) => (event) => {
    setFilters((prev) => ({ ...prev, [field]: event.target.value, page: 1 }));
  };

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm());
    setFormErrors({});
    setModalOpen(true);
  };

  const openEdit = (student) => {
    setEditing(student);
    setForm({
      name: student.user?.name || '',
      email: student.user?.email || '',
      password: '',
      enrollmentNo: student.enrollmentNo || '',
      department: student.department || 'CSE',
      semester: String(student.semester || 1),
      section: student.section || 'A',
      batch: student.batch || defaultBatch(),
      phone: student.phone || '',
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
    const email = form.email.trim();
    const phone = form.phone.trim();
    const enrollmentNo = form.enrollmentNo.trim().toUpperCase();
    const batch = form.batch.trim();

    if (name.length < 2 || name.length > 80) errors.name = 'Name must be 2-80 characters';
    if (!EMAIL_REGEX.test(email)) errors.email = 'Enter a valid email address';
    if (!editing) {
      if (form.password.length < 8) {
        errors.password = 'Password must be at least 8 characters';
      } else if (!/[A-Za-z]/.test(form.password) || !/[0-9]/.test(form.password)) {
        errors.password = 'Password must contain at least one letter and one number';
      }
      if (!ENROLLMENT_REGEX.test(enrollmentNo)) {
        errors.enrollmentNo = 'Use 4-20 letters, numbers or hyphens (e.g. CSE2023001)';
      }
    }
    if (!BATCH_REGEX.test(batch)) errors.batch = 'Batch must be in the format YYYY-YYYY';
    if (phone && !PHONE_REGEX.test(phone)) errors.phone = 'Enter a valid phone number (7-15 digits)';

    return errors;
  };

  const handleSave = async (event) => {
    event.preventDefault();
    const errors = validate();
    setFormErrors(errors);
    if (Object.keys(errors).length) return;

    setSaving(true);
    try {
      const phone = form.phone.trim();
      let res;
      if (editing) {
        res = await studentService.update(editing._id, {
          name: form.name.trim(),
          email: form.email.trim(),
          department: form.department,
          semester: Number(form.semester),
          section: form.section,
          batch: form.batch.trim(),
          phone: phone || null,
        });
      } else {
        const payload = {
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          enrollmentNo: form.enrollmentNo.trim().toUpperCase(),
          department: form.department,
          semester: Number(form.semester),
          section: form.section,
          batch: form.batch.trim(),
        };
        if (phone) payload.phone = phone;
        res = await studentService.create(payload);
      }
      toast.success(
        res.message || (editing ? 'Student updated successfully' : 'Student added successfully')
      );
      setModalOpen(false);
      if (!editing && filters.page !== 1) {
        setFilters((prev) => ({ ...prev, page: 1 }));
      } else {
        await load(filters);
      }
    } catch (err) {
      if (err.errors?.length) {
        const fieldErrors = {};
        err.errors.forEach((e) => {
          fieldErrors[e.field] = e.message;
        });
        setFormErrors(fieldErrors);
      }
      toast.error(err.message || 'Unable to save student');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await studentService.remove(deleteTarget._id);
      toast.success(res.message || 'Student deleted successfully');
      setDeleteTarget(null);
      if (students.length === 1 && filters.page > 1) {
        setFilters((prev) => ({ ...prev, page: prev.page - 1 }));
      } else {
        await load(filters);
      }
    } catch (err) {
      toast.error(err.message || 'Unable to delete student');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-7 w-40" />
          <Skeleton className="h-4 w-80" />
        </div>
        <Card className="p-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-11 w-full" />
            ))}
          </div>
        </Card>
        <Card className="p-6">
          <div className="space-y-4">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        </Card>
      </div>
    );
  }

  if (error && !students.length) {
    return (
      <Card>
        <ErrorState message={error} onRetry={() => load(filters, true)} />
      </Card>
    );
  }

  const formTitle = editing ? 'Edit student' : 'Add new student';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Students"
        description="Manage students in your assigned classes — add, edit and view their records."
      >
        <Button icon={UserPlus} onClick={openAdd}>
          Add student
        </Button>
      </PageHeader>

      <Card>
        <div className="flex flex-wrap items-end gap-3 px-5 pt-5 sm:px-6">
          <Input
            icon={Search}
            placeholder="Search by name, email or enrollment no..."
            className="w-full sm:min-w-[240px] sm:flex-1"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <Select
            label="Department"
            className="w-full sm:w-36"
            value={filters.department}
            onChange={updateFilter('department')}
          >
            <option value="">All</option>
            {DEPARTMENTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </Select>
          <Select
            label="Semester"
            className="w-full sm:w-36"
            value={filters.semester}
            onChange={updateFilter('semester')}
          >
            <option value="">All</option>
            {SEMESTER_OPTIONS.map((s) => (
              <option key={s.value} value={s.value}>
                Sem {s.value}
              </option>
            ))}
          </Select>
          <Select
            label="Section"
            className="w-full sm:w-28"
            value={filters.section}
            onChange={updateFilter('section')}
          >
            <option value="">All</option>
            {SECTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
          {hasFilters && (
            <Button variant="ghost" size="md" icon={X} onClick={clearFilters}>
              Clear
            </Button>
          )}
        </div>
        <div className="flex items-center justify-between gap-3 px-5 pb-4 pt-3 sm:px-6">
          <p className="text-xs text-slate-500">
            {meta ? `${meta.total} student${meta.total === 1 ? '' : 's'} found` : ' '}
            {tableLoading && (
              <span className="ml-2 inline-flex items-center gap-1 text-indigo-500">
                <Filter className="h-3 w-3 animate-pulse" /> Updating...
              </span>
            )}
          </p>
        </div>

        {error && (
          <p className="mx-5 mb-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-600 sm:mx-6">
            {error}
          </p>
        )}

        {students.length ? (
          <div className="overflow-x-auto border-t border-slate-100 scrollbar-thin">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60 text-xs uppercase tracking-wide text-slate-400">
                  <th className="px-5 py-3 font-semibold sm:px-6">Student</th>
                  <th className="px-3 py-3 font-semibold">Enrollment</th>
                  <th className="px-3 py-3 font-semibold">Class</th>
                  <th className="px-3 py-3 font-semibold">Batch</th>
                  <th className="px-3 py-3 font-semibold">Phone</th>
                  <th className="px-3 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold sm:px-6">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {students.map((student) => (
                  <tr key={student._id} className="transition-colors hover:bg-slate-50/60">
                    <td className="px-5 py-3.5 sm:px-6">
                      <div className="flex items-center gap-3">
                        <Avatar name={student.user?.name || 'Student'} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-800">
                            {student.user?.name || '—'}
                          </p>
                          <p className="truncate text-xs text-slate-400">{student.user?.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3.5 font-mono text-xs text-slate-600">
                      {student.enrollmentNo}
                    </td>
                    <td className="px-3 py-3.5">
                      <Badge variant="info">
                        {student.department} · Sem {student.semester}
                      </Badge>
                      <p className="mt-1 text-xs text-slate-400">Section {student.section}</p>
                    </td>
                    <td className="px-3 py-3.5 text-slate-600">{student.batch}</td>
                    <td className="px-3 py-3.5 text-slate-600">{student.phone || '—'}</td>
                    <td className="px-3 py-3.5">
                      <Badge variant={student.user?.isActive === false ? 'neutral' : 'success'} dot>
                        {student.user?.isActive === false ? 'Inactive' : 'Active'}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 sm:px-6">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          to={`/teacher/students/${student._id}`}
                          className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-indigo-50 hover:text-indigo-600"
                          title="View student"
                          aria-label={`View ${student.user?.name}`}
                        >
                          <Eye className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => openEdit(student)}
                          className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
                          title="Edit student"
                          aria-label={`Edit ${student.user?.name}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(student)}
                          className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600"
                          title="Delete student"
                          aria-label={`Delete ${student.user?.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={Users}
            title={hasFilters ? 'No students match your filters' : 'No students yet'}
            description={
              hasFilters
                ? 'Try adjusting or clearing the search and filters.'
                : 'Add your first student to start managing your class.'
            }
            action={
              hasFilters ? (
                <Button variant="secondary" icon={X} onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : (
                <Button icon={UserPlus} onClick={openAdd}>
                  Add student
                </Button>
              )
            }
          />
        )}

        {meta && students.length > 0 && (
          <Pagination
            meta={meta}
            onPageChange={(page) => setFilters((prev) => ({ ...prev, page }))}
          />
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={closeModal}
        size="lg"
        title={formTitle}
        description={
          editing
            ? `Update details for ${editing.user?.name || 'student'}.`
            : 'Create a student account and enrollment record. The student can log in with the email and password you set.'
        }
        footer={
          <>
            <Button variant="secondary" onClick={closeModal} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="student-form" loading={saving}>
              {editing ? 'Save changes' : 'Add student'}
            </Button>
          </>
        }
      >
        <form id="student-form" onSubmit={handleSave} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Full name"
              name="name"
              icon={Users}
              placeholder="e.g. Aarav Mehta"
              value={form.name}
              error={formErrors.name}
              onChange={updateField('name')}
            />
            <Input
              label="Email address"
              name="email"
              type="email"
              icon={Mail}
              placeholder="student@campus.edu"
              value={form.email}
              error={formErrors.email}
              onChange={updateField('email')}
            />
          </div>

          {!editing && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Temporary password"
                name="password"
                type="password"
                placeholder="Minimum 8 characters"
                hint="At least 8 characters with one letter and one number."
                value={form.password}
                error={formErrors.password}
                onChange={updateField('password')}
                autoComplete="new-password"
              />
              <Input
                label="Enrollment number"
                name="enrollmentNo"
                icon={Hash}
                placeholder="e.g. CSE2023001"
                value={form.enrollmentNo}
                error={formErrors.enrollmentNo}
                onChange={updateField('enrollmentNo')}
              />
            </div>
          )}

          {editing && (
            <Input
              label="Enrollment number"
              name="enrollmentNo"
              icon={Hash}
              value={form.enrollmentNo}
              readOnly
              hint="Enrollment numbers cannot be changed."
            />
          )}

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
            <Select
              label="Section"
              name="section"
              value={form.section}
              error={formErrors.section}
              onChange={updateField('section')}
            >
              {SECTIONS.map((s) => (
                <option key={s} value={s}>
                  Section {s}
                </option>
              ))}
            </Select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Batch"
              name="batch"
              icon={CalendarRange}
              placeholder="2023-2027"
              value={form.batch}
              error={formErrors.batch}
              onChange={updateField('batch')}
            />
            <Input
              label="Phone number (optional)"
              name="phone"
              type="tel"
              icon={Phone}
              placeholder="+91 98765 43210"
              value={form.phone}
              error={formErrors.phone}
              onChange={updateField('phone')}
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => (deleting ? null : setDeleteTarget(null))}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete student"
        message={`Are you sure you want to delete ${deleteTarget?.user?.name || 'this student'}? This will permanently remove the student account along with all related attendance, results, submissions and fee records. This action cannot be undone.`}
        confirmLabel="Delete student"
      />
    </div>
  );
};

export default TeacherStudents;
