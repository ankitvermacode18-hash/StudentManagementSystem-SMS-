import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  UserPlus,
  AlertCircle,
  User,
  Hash,
  Phone,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import Input, { Select } from '../../components/ui/Input.jsx';
import Button from '../../components/ui/Button.jsx';
import { DEPARTMENTS, DEPARTMENT_NAMES, SEMESTER_OPTIONS } from '../../utils/constants.js';

const INITIAL_FORM = {
  name: '',
  email: '',
  password: '',
  confirmPassword: '',
  enrollmentNo: '',
  department: 'CSE',
  semester: 5,
  batch: '2024-2028',
  phone: '',
};

const RegisterPage = () => {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const updateField = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    setErrors((prev) => ({ ...prev, [field]: '' }));
    setServerError('');
  };

  const validate = () => {
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Enter your full name';
    if (!form.email.trim()) next.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      next.email = 'Enter a valid email address';
    if (form.password.length < 8) next.password = 'Password must be at least 8 characters';
    else if (!/[A-Za-z]/.test(form.password) || !/[0-9]/.test(form.password))
      next.password = 'Use at least one letter and one number';
    if (form.confirmPassword !== form.password) next.confirmPassword = 'Passwords do not match';
    if (!/^[A-Za-z0-9-]{4,20}$/.test(form.enrollmentNo.trim()))
      next.enrollmentNo = 'Enrollment number must be 4-20 letters, numbers or hyphens';
    if (!/^\d{4}-\d{4}$/.test(form.batch.trim())) next.batch = 'Use the format YYYY-YYYY';
    if (form.phone && !/^[0-9+\-\s()]{7,15}$/.test(form.phone.trim()))
      next.phone = 'Enter a valid phone number';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;

    setLoading(true);
    setServerError('');
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        enrollmentNo: form.enrollmentNo.trim().toUpperCase(),
        department: form.department,
        semester: Number(form.semester),
        batch: form.batch.trim(),
        ...(form.phone.trim() ? { phone: form.phone.trim() } : {}),
      };
      const data = await register(payload);
      toast.success(`Welcome to CampusFlow, ${data.user.name.split(' ')[0]}!`);
      navigate('/student/dashboard', { replace: true });
    } catch (error) {
      if (error.errors?.length) {
        const fieldErrors = {};
        error.errors.forEach((err) => {
          if (err.field) fieldErrors[err.field] = err.message;
        });
        setErrors((prev) => ({ ...prev, ...fieldErrors }));
      }
      setServerError(error.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="mb-7">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Create your student account</h1>
        <p className="mt-1.5 text-sm text-slate-500">
          Register with your enrollment details to access your academic dashboard.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card sm:p-8">
        {serverError && (
          <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <Input
            label="Full name"
            name="name"
            placeholder="e.g. Aarav Mehta"
            icon={User}
            value={form.name}
            onChange={updateField('name')}
            error={errors.name}
            autoComplete="name"
          />

          <Input
            label="Email address"
            name="email"
            type="email"
            placeholder="you@campus.edu"
            icon={Mail}
            value={form.email}
            onChange={updateField('email')}
            error={errors.email}
            autoComplete="email"
          />

          <Input
            label="Enrollment number"
            name="enrollmentNo"
            placeholder="e.g. CSE2024015"
            icon={Hash}
            value={form.enrollmentNo}
            onChange={updateField('enrollmentNo')}
            error={errors.enrollmentNo}
            hint="Use the enrollment number issued by your college"
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Department"
              name="department"
              value={form.department}
              onChange={updateField('department')}
              error={errors.department}
            >
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept} — {DEPARTMENT_NAMES[dept]}
                </option>
              ))}
            </Select>

            <Select
              label="Current semester"
              name="semester"
              value={form.semester}
              onChange={updateField('semester')}
              error={errors.semester}
            >
              {SEMESTER_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Batch"
              name="batch"
              placeholder="2024-2028"
              value={form.batch}
              onChange={updateField('batch')}
              error={errors.batch}
            />
            <Input
              label="Phone (optional)"
              name="phone"
              placeholder="9876543210"
              icon={Phone}
              value={form.phone}
              onChange={updateField('phone')}
              error={errors.phone}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="relative">
              <Input
                label="Password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Min. 8 characters"
                icon={Lock}
                value={form.password}
                onChange={updateField('password')}
                error={errors.password}
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-[34px] rounded-md p-1 text-slate-400 transition-colors hover:text-slate-600"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <Input
              label="Confirm password"
              name="confirmPassword"
              type={showPassword ? 'text' : 'password'}
              placeholder="Repeat password"
              icon={Lock}
              value={form.confirmPassword}
              onChange={updateField('confirmPassword')}
              error={errors.confirmPassword}
              autoComplete="new-password"
            />
          </div>

          <Button type="submit" loading={loading} icon={UserPlus} className="mt-2 w-full" size="lg">
            {loading ? 'Creating account...' : 'Create account'}
          </Button>
        </form>
      </div>

      <p className="mt-6 text-center text-sm text-slate-500">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-700">
          Sign in
        </Link>
      </p>
    </div>
  );
};

export default RegisterPage;
