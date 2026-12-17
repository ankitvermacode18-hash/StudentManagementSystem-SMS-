import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  GraduationCap,
  ClipboardList,
  Wallet,
  ArrowRight,
  TrendingUp,
  Clock,
  CheckCircle2,
  FileText,
  UserRound,
  BookOpen,
  AlertTriangle,
  Layers,
} from 'lucide-react';
import { studentService } from '../../services/studentService.js';
import StatCard from '../../components/dashboard/StatCard.jsx';
import { Card, CardHeader } from '../../components/ui/Card.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import ProgressBar from '../../components/ui/ProgressBar.jsx';
import Avatar from '../../components/ui/Avatar.jsx';
import AttendanceDonut from '../../components/charts/AttendanceDonut.jsx';
import AreaTrendChart from '../../components/charts/AreaTrendChart.jsx';
import {
  attendanceTone,
  daysUntil,
  formatCurrency,
  formatDate,
  relativeDue,
} from '../../utils/format.js';
import { FEE_STATUS_META, GRADE_VARIANTS } from '../../utils/constants.js';

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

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
        <Skeleton className="mx-auto mt-6 h-44 w-44 rounded-full" />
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

const StudentDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await studentService.dashboard();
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

  const { student, stats, attendanceBySubject, sgpaTrend, latestResults, pendingList, fees, subjects } = data;
  const firstName = student.user.name.split(' ')[0];
  const attendance = stats.attendance;
  const feeSummary = stats.feeSummary;
  const hasPendingFee = feeSummary.pending > 0;
  const latestFee = fees.latest;
  const totalSubjectCredits = subjects.reduce((sum, s) => sum + s.credits, 0);
  const classTeacher = student.classTeacher;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-indigo-600">{greeting()}</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Welcome back, {firstName}
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            {student.enrollmentNo} · {student.department} · Semester {student.semester} · Section{' '}
            {student.section} · Batch {student.batch}
          </p>
        </div>
        <Link
          to="/student/profile"
          className="inline-flex items-center gap-2 self-start rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 sm:self-auto"
        >
          <UserRound className="h-4 w-4" />
          View profile
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Attendance"
          value={`${attendance.percentage}%`}
          hint={`${attendance.present} of ${attendance.total} classes attended`}
          icon={CalendarCheck}
          tone={attendance.percentage >= 75 ? 'emerald' : attendance.percentage >= 60 ? 'amber' : 'rose'}
        />
        <StatCard
          label="CGPA"
          value={Number(stats.cgpa).toFixed(2)}
          hint={`Latest SGPA ${Number(stats.latestSGPA).toFixed(2)}`}
          icon={GraduationCap}
          tone="indigo"
        />
        <StatCard
          label="Pending assignments"
          value={stats.pendingAssignments}
          hint={
            stats.upcomingDeadlines > 0
              ? `${stats.upcomingDeadlines} upcoming deadline${stats.upcomingDeadlines > 1 ? 's' : ''}`
              : 'Nothing due right now'
          }
          icon={ClipboardList}
          tone="amber"
        />
        <StatCard
          label="Fees pending"
          value={formatCurrency(feeSummary.pending)}
          hint={
            hasPendingFee && latestFee
              ? `Sem ${latestFee.semester} · ${FEE_STATUS_META[latestFee.status]?.label}`
              : 'All dues cleared'
          }
          icon={Wallet}
          tone={hasPendingFee ? 'rose' : 'emerald'}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Academic performance"
            subtitle="SGPA trend across semesters"
            icon={TrendingUp}
            action={
              <Link
                to="/student/results"
                className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
              >
                View results <ArrowRight className="h-4 w-4" />
              </Link>
            }
          />
          <div className="px-3 pb-4 pt-2 sm:px-4">
            {sgpaTrend.length ? (
              <AreaTrendChart
                data={sgpaTrend}
                xKey="semester"
                yKey="sgpa"
                domain={[0, 10]}
                ticks={[0, 2, 4, 6, 8, 10]}
                gradientId="studentSgpaFill"
                valueFormatter={(value) => `SGPA ${Number(value).toFixed(2)}`}
              />
            ) : (
              <EmptyState
                icon={GraduationCap}
                title="No results yet"
                description="Your SGPA trend will appear here once results are published."
              />
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Attendance overview" subtitle="All subjects combined" icon={CalendarCheck} />
          <div className="px-5 pb-6 pt-3 sm:px-6">
            <AttendanceDonut
              present={attendance.present}
              absent={attendance.absent}
              percentage={attendance.percentage}
            />
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-emerald-50/70 px-3.5 py-3">
                <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" /> Present
                </p>
                <p className="mt-1 text-lg font-bold text-slate-900">{attendance.present}</p>
              </div>
              <div className="rounded-xl bg-rose-50/70 px-3.5 py-3">
                <p className="flex items-center gap-1.5 text-xs font-medium text-rose-700">
                  <span className="h-2 w-2 rounded-full bg-rose-500" /> Absent
                </p>
                <p className="mt-1 text-lg font-bold text-slate-900">{attendance.absent}</p>
              </div>
            </div>
            {attendance.total > 0 && attendance.percentage < 75 && (
              <p className="mt-4 flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2.5 text-xs leading-relaxed text-amber-700">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                Attendance is below 75%. Attend classes regularly to stay exam-eligible.
              </p>
            )}
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Latest examination results"
            subtitle={
              latestResults
                ? `Semester ${latestResults.semester} · SGPA ${Number(latestResults.sgpa).toFixed(2)}`
                : 'No results published yet'
            }
            icon={FileText}
            action={
              latestResults ? (
                <Link
                  to="/student/results"
                  className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
                >
                  Full transcript <ArrowRight className="h-4 w-4" />
                </Link>
              ) : null
            }
          />
          {latestResults ? (
            <div className="overflow-x-auto px-5 pb-5 pt-3 sm:px-6 scrollbar-thin">
              <table className="w-full min-w-[480px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                    <th className="pb-2.5 font-semibold">Subject</th>
                    <th className="pb-2.5 text-center font-semibold">Credits</th>
                    <th className="pb-2.5 text-center font-semibold">Marks</th>
                    <th className="pb-2.5 text-right font-semibold">Grade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {latestResults.results.map((result) => (
                    <tr key={result._id}>
                      <td className="py-3 pr-4">
                        <p className="font-medium text-slate-800">{result.subject.name}</p>
                        <p className="text-xs text-slate-400">{result.subject.code}</p>
                      </td>
                      <td className="py-3 text-center text-slate-600">{result.credits}</td>
                      <td className="py-3 text-center text-slate-600">
                        {result.marksObtained}
                        <span className="text-slate-400"> / {result.maxMarks}</span>
                      </td>
                      <td className="py-3 text-right">
                        <Badge variant={GRADE_VARIANTS[result.grade] || 'neutral'}>{result.grade}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon={FileText}
              title="No results published yet"
              description="Once your teachers publish semester results, they will show up here."
            />
          )}
        </Card>

        <Card>
          <CardHeader title="Pending assignments" subtitle="Submit before the deadline" icon={Clock} />
          {pendingList.length ? (
            <div className="px-5 pb-5 pt-2 sm:px-6">
              <ul className="divide-y divide-slate-100">
                {pendingList.map((assignment) => {
                  const days = daysUntil(assignment.dueDate);
                  return (
                    <li key={assignment._id} className="py-3 first:pt-1">
                      <p className="text-sm font-medium text-slate-800">{assignment.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {assignment.subject?.name} · {assignment.maxMarks} marks
                      </p>
                      <p
                        className={`mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium ${
                          days < 0 ? 'text-rose-600' : days <= 3 ? 'text-amber-600' : 'text-slate-500'
                        }`}
                      >
                        <Clock className="h-3.5 w-3.5" />
                        {formatDate(assignment.dueDate)} · {relativeDue(assignment.dueDate)}
                      </p>
                    </li>
                  );
                })}
              </ul>
              <Link
                to="/student/assignments"
                className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
              >
                Open assignments <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <EmptyState
              icon={CheckCircle2}
              title="All caught up"
              description="You have no pending assignments right now."
            />
          )}
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Subject-wise attendance"
            subtitle="Minimum 75% attendance is recommended"
            icon={CalendarCheck}
            action={
              <Link
                to="/student/attendance"
                className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
              >
                Details <ArrowRight className="h-4 w-4" />
              </Link>
            }
          />
          {attendanceBySubject.length ? (
            <div className="space-y-4 px-5 pb-6 pt-4 sm:px-6">
              {attendanceBySubject.map((subject) => {
                const tone = attendanceTone(subject.percentage);
                return (
                  <div key={subject.subjectId}>
                    <div className="mb-1.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-800">{subject.name}</p>
                        <p className="text-xs text-slate-400">
                          {subject.code} · {subject.present}/{subject.total} classes
                        </p>
                      </div>
                      <span className={`text-sm font-semibold ${tone.text}`}>{subject.percentage}%</span>
                    </div>
                    <ProgressBar value={subject.percentage} color={tone.bar} size="sm" />
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={CalendarCheck}
              title="No attendance recorded yet"
              description="Attendance will appear here after your teachers start marking classes."
            />
          )}
        </Card>

        <Card>
          <CardHeader title="Fee status" subtitle="Latest semester record" icon={Wallet} />
          {latestFee ? (
            <div className="px-5 pb-6 pt-4 sm:px-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Semester {latestFee.semester} · {latestFee.academicYear}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Due {formatDate(latestFee.dueDate)}
                  </p>
                </div>
                <Badge variant={FEE_STATUS_META[latestFee.status]?.variant || 'neutral'} dot>
                  {FEE_STATUS_META[latestFee.status]?.label || latestFee.status}
                </Badge>
              </div>
              <div className="mt-4 space-y-2.5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Total fee</span>
                  <span className="font-medium text-slate-800">{formatCurrency(latestFee.totalAmount)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Paid</span>
                  <span className="font-medium text-emerald-600">{formatCurrency(latestFee.paidAmount)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Pending</span>
                  <span className={`font-semibold ${latestFee.pendingAmount > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                    {formatCurrency(latestFee.pendingAmount)}
                  </span>
                </div>
              </div>
              <ProgressBar
                className="mt-4"
                value={latestFee.totalAmount ? (latestFee.paidAmount / latestFee.totalAmount) * 100 : 0}
                color="bg-indigo-500"
              />
              <Link
                to="/student/fees"
                className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
              >
                Fee details <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <EmptyState
              icon={Wallet}
              title="No fee records yet"
              description="Your semester fee records will appear here."
            />
          )}
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Current semester subjects"
            subtitle={`Semester ${student.semester} · ${student.department}`}
            icon={BookOpen}
            action={
              <Badge variant="info">
                <Layers className="h-3.5 w-3.5" /> {totalSubjectCredits} credits
              </Badge>
            }
          />
          {subjects.length ? (
            <div className="grid gap-3 px-5 pb-6 pt-4 sm:grid-cols-2 sm:px-6">
              {subjects.map((subject) => (
                <div
                  key={subject._id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-800">{subject.name}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {subject.code} · {subject.teacher?.user?.name || 'Faculty not assigned'}
                    </p>
                  </div>
                  <Badge variant="neutral" className="shrink-0">
                    {subject.credits} cr
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={BookOpen}
              title="No subjects assigned"
              description="Subjects for your current semester will be listed here."
            />
          )}
        </Card>

        <Card>
          <CardHeader title="Class teacher" subtitle="Your faculty mentor" icon={UserRound} />
          {classTeacher ? (
            <div className="px-5 pb-6 pt-4 sm:px-6">
              <div className="flex items-center gap-3.5">
                <Avatar name={classTeacher.user?.name || 'Faculty'} size="lg" />
                <div className="min-w-0">
                  <p className="truncate text-base font-semibold text-slate-900">
                    {classTeacher.user?.name}
                  </p>
                  <p className="text-sm text-slate-500">{classTeacher.designation}</p>
                </div>
              </div>
              <dl className="mt-5 space-y-3 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-500">Email</dt>
                  <dd className="truncate font-medium text-slate-800">{classTeacher.user?.email || '—'}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-500">Phone</dt>
                  <dd className="font-medium text-slate-800">{classTeacher.phone || '—'}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-500">Office</dt>
                  <dd className="font-medium text-slate-800">{classTeacher.officeRoom || '—'}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-500">Department</dt>
                  <dd className="font-medium text-slate-800">{classTeacher.department}</dd>
                </div>
              </dl>
            </div>
          ) : (
            <EmptyState
              icon={UserRound}
              title="No class teacher assigned"
              description="A class teacher will be assigned by the department soon."
            />
          )}
        </Card>
      </div>
    </div>
  );
};

export default StudentDashboard;
