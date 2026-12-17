import { useEffect, useMemo, useState } from 'react';
import {
  UserRound,
  Mail,
  Phone,
  CalendarDays,
  MapPin,
  Users,
  GraduationCap,
  Save,
  RotateCcw,
  BookOpen,
  BadgeCheck,
  ShieldCheck,
} from 'lucide-react';
import { studentService } from '../../services/studentService.js';
import { useAuth } from '../../hooks/useAuth.js';
import { useToast } from '../../hooks/useToast.js';
import PageHeader from '../../components/ui/PageHeader.jsx';
import { Card, CardHeader } from '../../components/ui/Card.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Avatar from '../../components/ui/Avatar.jsx';
import Button from '../../components/ui/Button.jsx';
import Input, { Select, Textarea } from '../../components/ui/Input.jsx';
import { formatDate, toDateInput } from '../../utils/format.js';
import { DEPARTMENT_NAMES } from '../../utils/constants.js';

const toForm = (profile) => ({
  name: profile?.user?.name || '',
  phone: profile?.phone || '',
  dob: profile?.dob ? toDateInput(profile.dob) : '',
  gender: profile?.gender || '',
  address: profile?.address || '',
  guardianName: profile?.guardianName || '',
  guardianPhone: profile?.guardianPhone || '',
});

const PHONE_REGEX = /^[0-9+\-\s()]{7,15}$/;

const StudentProfile = () => {
  const { user, profile, refresh } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState(() => toForm(profile));
  const [initial, setInitial] = useState(() => toForm(profile));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const next = toForm(profile);
    setForm(next);
    setInitial(next);
    setErrors({});
  }, [profile]);

  const dirty = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(initial),
    [form, initial]
  );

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

    if (name.length < 2) nextErrors.name = 'Name must be between 2 and 80 characters';
    if (name.length > 80) nextErrors.name = 'Name must be between 2 and 80 characters';
    if (form.phone.trim() && !PHONE_REGEX.test(form.phone.trim())) {
      nextErrors.phone = 'Enter a valid phone number (7-15 digits)';
    }
    if (form.guardianPhone.trim() && !PHONE_REGEX.test(form.guardianPhone.trim())) {
      nextErrors.guardianPhone = 'Enter a valid phone number (7-15 digits)';
    }
    if (form.address.trim().length > 250) {
      nextErrors.address = 'Address cannot exceed 250 characters';
    }
    if (form.guardianName.trim().length > 80) {
      nextErrors.guardianName = 'Guardian name cannot exceed 80 characters';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSaving(true);
    try {
      const payload = {
        name,
        phone: form.phone.trim() || null,
        dob: form.dob || null,
        gender: form.gender || null,
        address: form.address.trim(),
        guardianName: form.guardianName.trim(),
        guardianPhone: form.guardianPhone.trim() || null,
      };
      const res = await studentService.updateMe(payload);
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

  const classTeacher = profile?.classTeacher;
  const departmentName = profile?.department ? DEPARTMENT_NAMES[profile.department] : '';
  const email = user?.email || profile?.user?.email || '';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile"
        description="View your academic details and keep your personal information up to date."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6">
          <Card>
            <div className="flex flex-col items-center px-6 pb-6 pt-7 text-center">
              <Avatar name={user?.name || profile?.user?.name || 'Student'} size="xl" />
              <h2 className="mt-4 text-lg font-bold text-slate-900">
                {user?.name || profile?.user?.name || 'Student'}
              </h2>
              <p className="mt-0.5 break-all text-sm text-slate-500">{email}</p>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                <Badge variant="info">Student</Badge>
                {user?.isActive !== false && (
                  <Badge variant="success" dot>
                    Active
                  </Badge>
                )}
              </div>
              <div className="mt-5 grid w-full grid-cols-2 gap-3 text-left">
                <div className="rounded-xl bg-slate-50 px-3.5 py-3">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                    Enrollment
                  </p>
                  <p className="mt-1 truncate text-sm font-semibold text-slate-800">
                    {profile?.enrollmentNo || '—'}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 px-3.5 py-3">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                    Semester
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-800">
                    {profile?.semester ? `Semester ${profile.semester}` : '—'}
                  </p>
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Academic details" subtitle="Managed by the administration" icon={BookOpen} />
            <dl className="space-y-3.5 px-5 pb-6 pt-4 text-sm sm:px-6">
              <div className="flex items-start justify-between gap-3">
                <dt className="flex items-center gap-2 text-slate-500">
                  <BadgeCheck className="h-4 w-4 text-slate-400" /> Enrollment no.
                </dt>
                <dd className="text-right font-medium text-slate-800">{profile?.enrollmentNo || '—'}</dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="flex items-center gap-2 text-slate-500">
                  <GraduationCap className="h-4 w-4 text-slate-400" /> Department
                </dt>
                <dd className="text-right font-medium text-slate-800">
                  {profile?.department || '—'}
                  {departmentName ? (
                    <span className="block text-xs font-normal text-slate-400">{departmentName}</span>
                  ) : null}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="flex items-center gap-2 text-slate-500">
                  <BookOpen className="h-4 w-4 text-slate-400" /> Semester
                </dt>
                <dd className="text-right font-medium text-slate-800">
                  {profile?.semester ? `Semester ${profile.semester}` : '—'}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="flex items-center gap-2 text-slate-500">
                  <Users className="h-4 w-4 text-slate-400" /> Section
                </dt>
                <dd className="text-right font-medium text-slate-800">{profile?.section || '—'}</dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="flex items-center gap-2 text-slate-500">
                  <CalendarDays className="h-4 w-4 text-slate-400" /> Batch
                </dt>
                <dd className="text-right font-medium text-slate-800">{profile?.batch || '—'}</dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="flex items-center gap-2 text-slate-500">
                  <CalendarDays className="h-4 w-4 text-slate-400" /> Admitted on
                </dt>
                <dd className="text-right font-medium text-slate-800">
                  {formatDate(profile?.admissionDate)}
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
            <CardHeader title="Class teacher" subtitle="Your faculty mentor" icon={UserRound} />
            {classTeacher ? (
              <div className="px-5 pb-6 pt-4 sm:px-6">
                <div className="flex items-center gap-3.5">
                  <Avatar name={classTeacher.user?.name || 'Faculty'} size="lg" />
                  <div className="min-w-0">
                    <p className="truncate text-base font-semibold text-slate-900">
                      {classTeacher.user?.name || 'Faculty'}
                    </p>
                    <p className="text-sm text-slate-500">{classTeacher.designation || 'Faculty'}</p>
                  </div>
                </div>
                <dl className="mt-5 space-y-3 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="flex items-center gap-2 text-slate-500">
                      <Mail className="h-4 w-4 text-slate-400" /> Email
                    </dt>
                    <dd className="truncate font-medium text-slate-800">
                      {classTeacher.user?.email || '—'}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="flex items-center gap-2 text-slate-500">
                      <Phone className="h-4 w-4 text-slate-400" /> Phone
                    </dt>
                    <dd className="font-medium text-slate-800">{classTeacher.phone || '—'}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="flex items-center gap-2 text-slate-500">
                      <MapPin className="h-4 w-4 text-slate-400" /> Office
                    </dt>
                    <dd className="font-medium text-slate-800">{classTeacher.officeRoom || '—'}</dd>
                  </div>
                </dl>
              </div>
            ) : (
              <p className="px-5 pb-6 pt-4 text-sm text-slate-500 sm:px-6">
                No class teacher has been assigned yet.
              </p>
            )}
          </Card>
        </div>

        <div className="lg:col-span-2">
          <Card>
            <CardHeader
              title="Personal information"
              subtitle="Changes here are visible to your faculty and administration"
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
                <Input
                  label="Date of birth"
                  name="dob"
                  type="date"
                  value={form.dob}
                  error={errors.dob}
                  onChange={update('dob')}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  label="Gender"
                  name="gender"
                  value={form.gender}
                  error={errors.gender}
                  onChange={update('gender')}
                >
                  <option value="">Prefer not to say</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </Select>
                <Input
                  label="Guardian name"
                  name="guardianName"
                  icon={UserRound}
                  placeholder="Parent or guardian's name"
                  value={form.guardianName}
                  error={errors.guardianName}
                  onChange={update('guardianName')}
                />
              </div>

              <Input
                label="Guardian phone"
                name="guardianPhone"
                type="tel"
                icon={Phone}
                placeholder="+91 98765 43210"
                value={form.guardianPhone}
                error={errors.guardianPhone}
                onChange={update('guardianPhone')}
              />

              <Textarea
                label="Address"
                name="address"
                rows={3}
                placeholder="House no., street, city, state, PIN code"
                value={form.address}
                error={errors.address}
                hint={`${form.address.length}/250 characters`}
                onChange={update('address')}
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

export default StudentProfile;
