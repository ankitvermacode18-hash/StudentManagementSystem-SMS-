import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  BookOpen,
  ClipboardList,
  Clock,
  CalendarCheck,
  TrendingUp,
  BarChart3,
  ArrowRight,
  CheckCircle2,
  FileText,
  Plus,
  Upload,
  UserPlus,
  ChevronRight,
  Layers,
} from 'lucide-react';
import { teacherService } from '../../services/teacherService.js';
import StatCard from '../../components/dashboard/StatCard.jsx';
import { Card, CardHeader } from '../../components/ui/Card.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import ProgressBar from '../../components/ui/ProgressBar.jsx';
import AreaTrendChart from '../../components/charts/AreaTrendChart.jsx';
import BarSeriesChart from '../../components/charts/BarSeriesChart.jsx';
import { formatDate, formatDateShort, relativeDue } from '../../utils/format.js';
import { DEPARTMENT_NAMES } from '../../utils/constants.js';

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

const TASK_META = {
  grading: { icon: FileText, className: 'bg-amber-50 text-amber-600' },
  deadline: { icon: Clock, className: 'bg-sky-50 text-sky-600' },
  attendance: { icon: CalendarCheck, className: 'bg-rose-50 text-rose-600' },
};

const QUICK_ACTIONS = [
  { to: '/teacher/attendance', label: 'Mark attendance', description: 'Record today’s class attendance', icon: CalendarCheck, className: 'bg-emerald-50 text-emerald-600' },
  { to: '/teacher/assignments', label: 'New assignment', description: 'Create and publish an assignment', icon: Plus, className: 'bg-indigo-50 text-indigo-600' },
  { to: '/teacher/results', label: 'Upload results', description: 'Publish marks for a subject', icon: Upload, className: 'bg-violet-50 text-violet-600' },
  { to: '/teacher/students', label: 'Add student', description: 'Enroll a new student to your class', icon: UserPlus, className: 'bg-sky-50 text-sky-600' },
];

const DashboardSkeleton = () => (
  <div className="space-y-6">
    <div className="space-y-2.5">
      <Skeleton className="h-4 w-28" />
      <Skeleton className="h-8 w-72" />
      <Skeleton className="h-4 w-64" />
    </div>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {[0, 1, 2, 3].map((i) => (
        <StatCard key={i} loading />
      ))}
    </div>
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="p-6 lg:col-span-2">
        <Skeleton className="h-5 w-44" />
        <Skeleton className="mt-6 h-56 w-full" />
      </Card>
      <Card className="p-6">
        <Skeleton className="h-5 w-40" />
        <div className="mt-5 space-y-4">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      </Card>
    </div>
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="p-6 lg:col-span-2">
        <Skeleton className="h-5 w-52" />
        <div className="mt-5 space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      </Card>
      <Card className="p-6">
        <Skeleton className="h-5 w-44" />
        <div className="mt-5 space-y-4">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      </Card>
    </div>
  </div>
);

const TeacherDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await teacherService.dashboard();
      setData(res.data);
    } catch (err) {
      setError(err.message || 'Unable to load dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading && !data) return <DashboardSkeleton />;
  if (error && !data) {
    return (
      <Card>
        <ErrorState message={error} onRetry={load} />
      </Card>
    );
  }
  if (!data) return null;

  const {
    teacher,
    stats,
    attendanceTrend,
    performanceDistribution,
    subjectPerformance,
    recentAssignments,
    pendingTasks,
    subjects,
  } = data;

  const firstName = teacher.user?.name?.split(' ')[0] || 'Professor';
  const now = new Date();
  const totalResults = performanceDistribution.reduce((sum, b) => sum + b.count, 0);
  const trendData = attendanceTrend.map((item) => ({
    label: formatDateShort(item.date),
    percentage: item.percentage,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-indigo-600">{greeting()}</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Welcome back, {firstName}
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            {teacher.designation || 'Faculty'}
            {teacher.department
              ? ` · ${DEPARTMENT_NAMES[teacher.department] || teacher.department}`
              : ''}
            {teacher.employeeId ? ` · ${teacher.employeeId}` : ''}
          </p>
        </div>
        <Link
          to="/teacher/attendance"
          className="inline-flex items-center gap-2 self-start rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700 sm:self-auto"
        >
          <CalendarCheck className="h-4 w-4" />
          Mark attendance
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="My students"
          value={stats.totalStudents}
          hint={`${stats.totalSubjects} subject${stats.totalSubjects === 1 ? '' : 's'} assigned to you`}
          icon={Users}
          tone="indigo"
        />
        <StatCard
          label="Active assignments"
          value={stats.activeAssignments}
          hint="Currently open for submissions"
          icon={ClipboardList}
          tone="sky"
        />
        <StatCard
          label="Pending grading"
          value={stats.pendingGrading}
          hint={
            stats.pendingGrading > 0
              ? 'Submissions awaiting evaluation'
              : 'All submissions are graded'
          }
          icon={Clock}
          tone={stats.pendingGrading > 0 ? 'amber' : 'emerald'}
        />
        <StatCard
          label="Attendance today"
          value={stats.attendanceTodayMarked ? `${stats.attendanceTodayPercent}%` : '—'}
          hint={stats.attendanceTodayMarked ? 'Present across today’s marked classes' : 'Not marked yet'}
          icon={CalendarCheck}
          tone={
            stats.attendanceTodayMarked
              ? stats.attendanceTodayPercent >= 75
                ? 'emerald'
                : 'amber'
              : 'slate'
          }
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Attendance trend"
            subtitle="Class attendance percentage over the last 7 days"
            icon={TrendingUp}
            action={
              <Link
                to="/teacher/attendance"
                className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
              >
                Mark attendance <ArrowRight className="h-4 w-4" />
              </Link>
            }
          />
          <div className="px-3 pb-4 pt-2 sm:px-4">
            {trendData.length ? (
              <AreaTrendChart
                data={trendData}
                xKey="label"
                yKey="percentage"
                domain={[0, 100]}
                ticks={[0, 25, 50, 75, 100]}
                gradientId="teacherAttendanceFill"
                color="#0ea5e9"
              />
            ) : (
              <EmptyState
                icon={CalendarCheck}
                title="No attendance marked yet"
                description="Start marking attendance for your classes and the weekly trend will appear here."
                action={
                  <Link
                    to="/teacher/attendance"
                    className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700"
                  >
                    <CalendarCheck className="h-4 w-4" /> Mark attendance
                  </Link>
                }
              />
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Things to do"
            subtitle="Pending tasks and reminders"
            icon={CheckCircle2}
            action={
              pendingTasks.length ? <Badge variant="warning">{pendingTasks.length}</Badge> : null
            }
          />
          {pendingTasks.length ? (
            <ul className="divide-y divide-slate-100 px-5 pb-4 pt-2 sm:px-6">
              {pendingTasks.map((task, index) => {
                const meta = TASK_META[task.type] || TASK_META.deadline;
                const Icon = meta.icon;
                return (
                  <li key={`${task.type}-${index}`}>
                    <Link
                      to={task.link}
                      className="group flex items-start gap-3 rounded-lg py-3 transition-colors hover:bg-slate-50/70"
                    >
                      <span
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${meta.className}`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium text-slate-800">{task.title}</span>
                        <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">
                          {task.description}
                        </span>
                      </span>
                      <ChevronRight className="mt-1.5 h-4 w-4 shrink-0 text-slate-300 transition-colors group-hover:text-indigo-500" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState
              icon={CheckCircle2}
              title="You're all caught up"
              description="No pending tasks right now. Have a great day!"
            />
          )}
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Performance distribution"
            subtitle={`Marks distribution across ${totalResults} published result${totalResults === 1 ? '' : 's'}`}
            icon={BarChart3}
          />
          <div className="px-3 pb-5 pt-3 sm:px-4">
            {totalResults > 0 ? (
              <BarSeriesChart
                data={performanceDistribution.map((b) => ({
                  range: b.range,
                  count: b.count,
                  color: b.color,
                }))}
                xKey="range"
                yKey="count"
                domain={[0, 'auto']}
                barSize={44}
                valueFormatter={(value) => `${value} result${value === 1 ? '' : 's'}`}
              />
            ) : (
              <EmptyState
                icon={BarChart3}
                title="No results published yet"
                description="Publish marks for your subjects to see how your students are performing."
                action={
                  <Link
                    to="/teacher/results"
                    className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700"
                  >
                    <Upload className="h-4 w-4" /> Upload results
                  </Link>
                }
              />
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Subject performance" subtitle="Average marks and pass rate" icon={BookOpen} />
          {subjectPerformance.length ? (
            <div className="space-y-4 px-5 pb-6 pt-4 sm:px-6">
              {subjectPerformance.map((subject) => (
                <div key={subject.subjectId}>
                  <div className="mb-1.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-800">{subject.name}</p>
                      <p className="text-xs text-slate-400">
                        {subject.code} · {subject.total} result{subject.total === 1 ? '' : 's'} ·{' '}
                        {subject.passPercentage}% passed
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-semibold text-slate-700">
                      {subject.avgPercentage}%
                    </span>
                  </div>
                  <ProgressBar value={subject.avgPercentage} size="sm" />
                </div>
              ))}
              <p className="pt-1 text-xs text-slate-400">Average percentage per subject</p>
            </div>
          ) : (
            <EmptyState
              icon={BookOpen}
              title="No performance data"
              description="Subject-wise averages will appear once results are published."
            />
          )}
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Recent assignments"
            subtitle="Your latest assignments and submission progress"
            icon={ClipboardList}
            action={
              <Link
                to="/teacher/assignments"
                className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
              >
                View all <ArrowRight className="h-4 w-4" />
              </Link>
            }
          />
          {recentAssignments.length ? (
            <div className="overflow-x-auto px-5 pb-5 pt-3 sm:px-6 scrollbar-thin">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                    <th className="pb-2.5 font-semibold">Assignment</th>
                    <th className="pb-2.5 font-semibold">Due date</th>
                    <th className="pb-2.5 text-center font-semibold">Submissions</th>
                    <th className="pb-2.5 text-right font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {recentAssignments.map((assignment) => {
                    const active =
                      assignment.isActive && new Date(assignment.dueDate) >= now;
                    return (
                      <tr key={assignment._id} className="transition-colors hover:bg-slate-50/60">
                        <td className="py-3 pr-4">
                          <Link
                            to={`/teacher/assignments/${assignment._id}/submissions`}
                            className="font-medium text-slate-800 hover:text-indigo-600"
                          >
                            {assignment.title}
                          </Link>
                          <p className="mt-0.5 text-xs text-slate-400">
                            {assignment.subject?.name} ({assignment.subject?.code}) ·{' '}
                            {assignment.maxMarks} marks
                          </p>
                        </td>
                        <td className="py-3 pr-4">
                          <p className="text-slate-600">{formatDate(assignment.dueDate)}</p>
                          <p className="text-xs text-slate-400">{relativeDue(assignment.dueDate)}</p>
                        </td>
                        <td className="py-3 text-center">
                          <p className="font-medium text-slate-700">
                            {assignment.submissionCount}
                            <span className="font-normal text-slate-400">
                              {' '}
                              · {assignment.gradedCount} graded
                            </span>
                          </p>
                        </td>
                        <td className="py-3 text-right">
                          <Badge variant={active ? 'success' : 'neutral'} dot>
                            {active ? 'Active' : 'Closed'}
                          </Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon={ClipboardList}
              title="No assignments yet"
              description="Create your first assignment to start collecting submissions."
              action={
                <Link
                  to="/teacher/assignments"
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700"
                >
                  <Plus className="h-4 w-4" /> Create assignment
                </Link>
              }
            />
          )}
        </Card>

        <Card>
          <CardHeader title="Quick actions" subtitle="Shortcuts to common tasks" icon={Layers} />
          <div className="grid gap-2.5 px-5 pb-6 pt-4 sm:px-6">
            {QUICK_ACTIONS.map((action) => (
              <Link
                key={action.to + action.label}
                to={action.to}
                className="group flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/60 px-3.5 py-3 transition-colors hover:border-indigo-100 hover:bg-indigo-50/50"
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${action.className}`}
                >
                  <action.icon className="h-[18px] w-[18px]" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-slate-800">{action.label}</span>
                  <span className="mt-0.5 block truncate text-xs text-slate-500">
                    {action.description}
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 transition-colors group-hover:text-indigo-500" />
              </Link>
            ))}
          </div>
          {subjects.length > 0 && (
            <div className="border-t border-slate-100 px-5 py-4 sm:px-6">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Subjects this semester
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {subjects.map((subject) => (
                  <Badge key={subject._id} variant="neutral">
                    {subject.code}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default TeacherDashboard;
