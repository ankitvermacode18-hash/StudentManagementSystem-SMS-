import { Outlet } from 'react-router-dom';
import { GraduationCap, CalendarCheck, ClipboardList, GraduationCap as ResultsIcon, Wallet } from 'lucide-react';

const FEATURES = [
  {
    icon: CalendarCheck,
    title: 'Smart attendance tracking',
    text: 'Subject-wise attendance with live percentages and monthly insights.',
  },
  {
    icon: ResultsIcon,
    title: 'Results that add up',
    text: 'Automatic grade calculation, SGPA and CGPA across semesters.',
  },
  {
    icon: ClipboardList,
    title: 'Assignments made simple',
    text: 'Create, submit and grade with deadlines and late-submission tracking.',
  },
  {
    icon: Wallet,
    title: 'Transparent fee records',
    text: 'Semester-wise dues, receipts and complete payment history.',
  },
];

const AuthLayout = () => (
  <div className="flex min-h-screen bg-slate-50">
    <aside className="relative hidden w-[46%] flex-col justify-between overflow-hidden bg-slate-950 p-12 lg:flex">
      <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-indigo-600/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-violet-600/15 blur-3xl" />

      <div className="relative flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500">
          <GraduationCap className="h-6 w-6 text-white" />
        </span>
        <div>
          <p className="text-lg font-bold tracking-tight text-white">CampusFlow</p>
          <p className="text-xs font-medium text-slate-400">Smart Student Management</p>
        </div>
      </div>

      <div className="relative max-w-md">
        <h1 className="text-3xl font-bold leading-tight tracking-tight text-white">
          Run your campus academics from one place.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-400">
          A modern academic workspace for students and faculty — attendance, results,
          assignments and fees, all connected to real data.
        </p>

        <ul className="mt-9 space-y-5">
          {FEATURES.map((feature) => (
            <li key={feature.title} className="flex items-start gap-3.5">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/5 text-indigo-300 ring-1 ring-white/10">
                <feature.icon className="h-[18px] w-[18px]" />
              </span>
              <div>
                <p className="text-sm font-semibold text-slate-100">{feature.title}</p>
                <p className="mt-0.5 text-sm leading-relaxed text-slate-400">{feature.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <p className="relative text-xs text-slate-500">
        © {new Date().getFullYear()} CampusFlow · Smart Student Management System
      </p>
    </aside>

    <main className="flex flex-1 flex-col items-center justify-center px-4 py-10 sm:px-8">
      <div className="mb-8 flex items-center gap-3 lg:hidden">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600">
          <GraduationCap className="h-6 w-6 text-white" />
        </span>
        <div>
          <p className="text-lg font-bold tracking-tight text-slate-900">CampusFlow</p>
          <p className="text-xs font-medium text-slate-500">Smart Student Management</p>
        </div>
      </div>
      <div className="w-full max-w-md">
        <Outlet />
      </div>
      <p className="mt-10 text-center text-xs text-slate-400 lg:hidden">
        © {new Date().getFullYear()} CampusFlow · Smart Student Management System
      </p>
    </main>
  </div>
);

export default AuthLayout;
