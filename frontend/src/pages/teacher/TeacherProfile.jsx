import { useEffect, useMemo, useState } from 'react';
import {
  UserRound,
  Mail,
  Phone,
  CalendarDays,
  MapPin,
  Save,
  RotateCcw,
  BookOpen,
  BadgeCheck,
  ShieldCheck,
  Briefcase,
  Building2,
  Award,
} from 'lucide-react';
import { teacherService } from '../../services/teacherService.js';
import { subjectService } from '../../services/subjectService.js';
import { useAuth } from '../../hooks/useAuth.js';
import { useToast } from '../../hooks/useToast.js';
import PageHeader from '../../components/ui/PageHeader.jsx';
import { Card, CardHeader } from '../../components/ui/Card.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Avatar from '../../components/ui/Avatar.jsx';
import Button from '../../components/ui/Button.jsx';
import Input, { Select } from '../../components/ui/Input.jsx';
import { formatDate } from '../../utils/format.js';
import { DEPARTMENT_NAMES, DEPARTMENTS, DESIGNATIONS } from '../../utils/constants.js';

const toForm = (profile) => ({
  name: profile?.user?.name || '',
  phone: profile?.phone || '',
  designation: profile?.designation || '',
  department: profile?.department || '',
  qualification: profile?.qualification || '',
  officeRoom: profile?.officeRoom || '',
});

const PHONE_REGEX = /^[0-9+\-\s()]{7,15}$/;

const TeacherProfile = () => {
  const { user, profile, refresh } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState(() => toForm(profile));
  const [initial, setInitial] = useState(() => toForm(profile));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [subjects, setSubjects] = useState([]);

  useEffect(() => {
    const next = toForm(profile);
    setForm(next);
    setInitial(next);
    setErrors({});
  }, [profile]);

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

  const dirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(initial), [form, initial]);

  const update = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleReset = () => {
    setForm(initial);
    setErrors({});
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    const name = form.name.trim();

    if (name.length < 2 || name.length > 80) nextErrors.name = 'Name must be between 2 and 80 characters';
    if (form.phone.trim() && !PHONE_REGEX.test(form.phone.trim())) {
      nextErrors.phone = 'Enter a valid phone number (7-15 digits)';
    }
    if (form.qualification.trim().length > 120) {
      nextErrors.qualification = 'Qualification cannot exceed 120 characters';
    }
    if (form.officeRoom.trim().length > 30) {
      nextErrors.officeRoom = 'Office room cannot exceed 30 characters';
    }
    if (!DESIGNATIONS.includes(form.designation)) nextErrors.designation = 'Select a designation';
    if (!DEPARTMENTS.includes(form.department)) nextErrors.department = 'Select a department';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSaving(true);
    try {
      const res = await teacherService.updateMe({
        name,
        phone: form.phone.trim() || null,
        designation: form.designation,
        department: form.department,
        qualification: form.qualification.trim(),
        officeRoom: form.officeRoom.trim(),
      });
      await refresh();
      toast.success(res.message || 'Profile updated successfully');
    } catch (err) {
      if (err.errors?.length) {
        const fieldErrors = {};
        err.errors.forEach((e) => {
          fieldErrors[e.field] = e.message;
        });
        setErrors(fieldErrors);
      }
      toast.error(err.message || 'Unable to update profile');
    } finally {
      setSaving(false);
    }
  };

  const email = user?.email || profile?.user?.email || '';
  const departmentName = profile?.department ? DEPARTMENT_NAMES[profile.department] : '';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile"
        description="View your faculty details and keep your contact and professional information up to date."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6">
          <Card>
            <div className="flex flex-col items-center px-6 pb-6 pt-7 text-center">
              <Avatar name={user?.name || profile?.user?.name || 'Faculty'} size="xl" />
              <h2 className="mt-4 text-lg font-bold text-slate-900">
                {user?.name || profile?.user?.name || 'Faculty'}
              </h2>
              <p className="mt-0.5 break-all text-sm text-slate-500">{email}</p>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                <Badge variant="violet">Teacher</Badge>
                <Badge variant="info">{profile?.designation || 'Faculty'}</Badge>
                {user?.isActive !== false && (
                  <Badge variant="success" dot>
                    Active
                  </Badge>
                )}
              </div>
              <div className="mt-5 grid w-full grid-cols-2 gap-3 text-left">
                <div className="rounded-xl bg-slate-50 px-3.5 py-3">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                    Employee ID
                  </p>
                  <p className="mt-1 truncate text-sm font-semibold text-slate-800">
                    {profile?.employeeId || '—'}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 px-3.5 py-3">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                    Department
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-800">
                    {profile?.department || '—'}
                  </p>
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Professional details"
              subtitle="Managed by the administration"
              icon={Briefcase}
            />
            <dl className="space-y-3.5 px-5 pb-6 pt-4 text-sm sm:px-6">
              <div className="flex items-start justify-between gap-3">
                <dt className="flex items-center gap-2 text-slate-500">
                  <BadgeCheck className="h-4 w-4 text-slate-400" /> Employee ID
                </dt>
                <dd className="text-right font-medium text-slate-800">
                  {profile?.employeeId || '—'}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="flex items-center gap-2 text-slate-500">
                  <Building2 className="h-4 w-4 text-slate-400" /> Department
                </dt>
                <dd className="max-w-[60%] text-right font-medium text-slate-800">
                  {profile?.department || '—'}
                  {departmentName ? (
                    <span className="block text-xs font-normal text-slate-400">
                      {departmentName}
                    </span>
                  ) : null}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="flex items-center gap-2 text-slate-500">
                  <Award className="h-4 w-4 text-slate-400" /> Designation
                </dt>
                <dd className="text-right font-medium text-slate-800">
                  {profile?.designation || '—'}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="flex items-center gap-2 text-slate-500">
                  <BookOpen className="h-4 w-4 text-slate-400" /> Qualification
                </dt>
                <dd className="max-w-[60%] text-right font-medium text-slate-800">
                  {profile?.qualification || '—'}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="flex items-center gap-2 text-slate-500">
                  <MapPin className="h-4 w-4 text-slate-400" /> Office room
                </dt>
                <dd className="text-right font-medium text-slate-800">
                  {profile?.officeRoom || '—'}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="flex items-center gap-2 text-slate-500">
                  <CalendarDays className="h-4 w-4 text-slate-400" /> Joined on
                </dt>
                <dd className="text-right font-medium text-slate-800">
                  {formatDate(profile?.joinedDate)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="flex items-center gap-2 text-slate-500">
                  <ShieldCheck className="h-4 w-4 text-slate-400" /> Member since
                </dt>
                <dd className="text-right font-medium text-slate-800">
                  {formatDate(profile?.createdAt)}
                </dd>
              </div>
            </dl>
          </Card>

          <Card>
            <CardHeader
              title="Subjects teaching"
              subtitle={`${subjects.length} subject${subjects.length === 1 ? '' : 's'} assigned`}
              icon={BookOpen}
            />
            {subjects.length ? (
              <ul className="divide-y divide-slate-100 px-5 pb-4 pt-2 sm:px-6">
                {subjects.map((subject) => (
                  <li key={subject._id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-800">{subject.name}</p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {subject.code} · {subject.department} · Sem {subject.semester}
                      </p>
                    </div>
                    <Badge variant="neutral" className="shrink-0">
                      {subject.credits} cr
                    </Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-5 pb-6 pt-4 text-sm text-slate-500 sm:px-6">
                No subjects are assigned to you yet.
              </p>
            )}
          </Card>
        </div>

        <div className="lg:col-span-2">
          <Card>
            <CardHeader
              title="Personal & professional information"
              subtitle="Keep your contact details and office information current"
              icon={UserRound}
              action={
                dirty ? (
                  <Badge variant="warning" dot>
                    Unsaved changes
                  </Badge>
                ) : null
              }
            />
            <form onSubmit={handleSubmit} className="space-y-5 px-5 pb-6 pt-5 sm:px-6" noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Full name"
                  name="name"
                  icon={UserRound}
                  placeholder="Your full name"
                  value={form.name}
                  error={errors.name}
                  onChange={update('name')}
                  autoComplete="name"
                />
                <Input
                  label="Email address"
                  name="email"
                  type="email"
                  icon={Mail}
                  value={email}
                  readOnly
                  hint="Email cannot be changed from here. Contact the administration office."
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Phone number"
                  name="phone"
                  type="tel"
                  icon={Phone}
                  placeholder="+91 98765 43210"
                  value={form.phone}
                  error={errors.phone}
                  onChange={update('phone')}
                  autoComplete="tel"
                />
                <Select
                  label="Designation"
                  name="designation"
                  value={form.designation}
                  error={errors.designation}
                  onChange={update('designation')}
                >
                  <option value="">Select designation</option>
                  {DESIGNATIONS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  label="Department"
                  name="department"
                  value={form.department}
                  error={errors.department}
                  onChange={update('department')}
                >
                  <option value="">Select department</option>
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>
                      {d} — {DEPARTMENT_NAMES[d]}
                    </option>
                  ))}
                </Select>
                <Input
                  label="Office room"
                  name="officeRoom"
                  icon={MapPin}
                  placeholder="e.g. CSE-204"
                  value={form.officeRoom}
                  error={errors.officeRoom}
                  onChange={update('officeRoom')}
                />
              </div>

              <Input
                label="Qualification"
                name="qualification"
                icon={Award}
                placeholder="e.g. M.Tech (Computer Science), Ph.D."
                value={form.qualification}
                error={errors.qualification}
                onChange={update('qualification')}
              />

              <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-5">
                <Button
                  variant="secondary"
                  icon={RotateCcw}
                  onClick={handleReset}
                  disabled={!dirty || saving}
                >
                  Reset
                </Button>
                <Button type="submit" icon={Save} loading={saving} disabled={!dirty}>
                  Save changes
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default TeacherProfile;
