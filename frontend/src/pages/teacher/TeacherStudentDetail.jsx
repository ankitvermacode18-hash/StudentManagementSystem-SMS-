import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Mail,
  Phone,
  CalendarDays,
  MapPin,
  Users,
  GraduationCap,
  CalendarCheck,
  Layers,
  BookOpen,
  UserRound,
  Award,
  AlertTriangle,
} from 'lucide-react';
import { studentService } from '../../services/studentService.js';
import { attendanceService } from '../../services/attendanceService.js';
import { resultService } from '../../services/resultService.js';
import { Card, CardHeader } from '../../components/ui/Card.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Avatar from '../../components/ui/Avatar.jsx';
import Button from '../../components/ui/Button.jsx';
import Tabs from '../../components/ui/Tabs.jsx';
import StatCard from '../../components/dashboard/StatCard.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import ProgressBar from '../../components/ui/ProgressBar.jsx';
import AttendanceDonut from '../../components/charts/AttendanceDonut.jsx';
import { attendanceTone, formatDate } from '../../utils/format.js';
import {
  DEPARTMENT_NAMES,
  GRADE_VARIANTS,
  GRADE_SCALE,
} from '../../utils/constants.js';

const TeacherStudentDetail = () => {
  const { id } = useParams();
  const [student, setStudent] = useState(null);
  const [attendance, setAttendance] = useState(null);
  const [transcript, setTranscript] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedSemester, setSelectedSemester] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [studentRes, attendanceRes, resultRes] = await Promise.all([
        studentService.getById(id),
        attendanceService.summary(id),
        resultService.forStudent(id),
      ]);
      setStudent(studentRes.data);
      setAttendance(attendanceRes.data);
      const transcriptData = resultRes.data.transcript;
      setTranscript(transcriptData);
      if (transcriptData.semesters.length) {
        setSelectedSemester(transcriptData.semesters[transcriptData.semesters.length - 1].semester);
      }
    } catch (err) {
      setError(err.message || 'Unable to load student details');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-5 w-32" />
        <Card className="p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <Skeleton className="h-20 w-20 rounded-full" />
            <div className="flex-1 space-y-2.5">
              <Skeleton className="h-6 w-52" />
              <Skeleton className="h-4 w-72" />
              <Skeleton className="h-5 w-64" />
            </div>
          </div>
        </Card>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <StatCard key={i} loading />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="p-6">
            <Skeleton className="h-5 w-40" />
            <div className="mt-5 space-y-4">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-6 w-full" />
              ))}
            </div>
          </Card>
          <Card className="p-6 lg:col-span-2">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="mt-6 h-52 w-full" />
          </Card>
        </div>
      </div>
    );
  }

  if (error || !student) {
    return (
      <div className="space-y-4">
        <Link
          to="/teacher/students"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800"
        >
          <ArrowLeft className="h-4 w-4" /> Back to students
        </Link>
        <Card>
          <ErrorState message={error || 'Student not found'} onRetry={load} />
        </Card>
      </div>
    );
  }

  const summary = attendance?.summary || { total: 0, present: 0, absent: 0, percentage: 0 };
  const bySubject = attendance?.bySubject || [];
  const classTeacher = student.classTeacher;
  const semesters = transcript?.semesters || [];
  const selected = semesters.find((s) => s.semester === selectedSemester) || semesters[semesters.length - 1];
  const backlogs = semesters
    .flatMap((s) => s.results)
    .filter((r) => r.grade === 'F').length;
  const departmentName = DEPARTMENT_NAMES[student.department] || student.department;

  return (
    <div className="space-y-6">
      <Link
        to="/teacher/students"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-slate-800"
      >
        <ArrowLeft className="h-4 w-4" /> Back to students
      </Link>

      <Card className="p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <Avatar name={student.user?.name || 'Student'} size="xl" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-bold tracking-tight text-slate-900">
                {student.user?.name}
              </h1>
              <Badge variant={student.user?.isActive === false ? 'neutral' : 'success'} dot>
                {student.user?.isActive === false ? 'Inactive' : 'Active'}
              </Badge>
            </div>
            <p className="mt-1 break-all text-sm text-slate-500">{student.user?.email}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Badge variant="info">
                {student.department} · Semester {student.semester}
              </Badge>
              <Badge variant="neutral">Section {student.section}</Badge>
              <Badge variant="neutral">Batch {student.batch}</Badge>
              <Badge variant="violet">{student.enrollmentNo}</Badge>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Attendance"
          value={`${summary.percentage}%`}
          hint={`${summary.present} of ${summary.total} classes attended`}
          icon={CalendarCheck}
          tone={summary.percentage >= 75 ? 'emerald' : summary.percentage >= 60 ? 'amber' : 'rose'}
        />
        <StatCard
          label="CGPA"
          value={Number(transcript?.cgpa || 0).toFixed(2)}
          hint={
            transcript?.latestSemester
              ? `Latest SGPA ${Number(transcript.latestSGPA).toFixed(2)} (Sem ${transcript.latestSemester})`
              : 'No results yet'
          }
          icon={GraduationCap}
          tone="indigo"
        />
        <StatCard
          label="Credits earned"
          value={`${transcript?.earnedCredits || 0} / ${transcript?.totalCredits || 0}`}
          hint="Earned vs registered credits"
          icon={Layers}
          tone="sky"
        />
        <StatCard
          label="Backlogs"
          value={backlogs}
          hint={backlogs === 0 ? 'No failed subjects' : 'Failed subjects on record'}
          icon={AlertTriangle}
          tone={backlogs === 0 ? 'emerald' : 'rose'}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6">
          <Card>
            <CardHeader title="Personal details" subtitle="Contact and guardian information" icon={UserRound} />
            <dl className="space-y-3.5 px-5 pb-6 pt-4 text-sm sm:px-6">
              <div className="flex items-start justify-between gap-3">
                <dt className="flex items-center gap-2 text-slate-500">
                  <Mail className="h-4 w-4 text-slate-400" /> Email
                </dt>
                <dd className="break-all text-right font-medium text-slate-800">
                  {student.user?.email || '—'}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="flex items-center gap-2 text-slate-500">
                  <Phone className="h-4 w-4 text-slate-400" /> Phone
                </dt>
                <dd className="text-right font-medium text-slate-800">{student.phone || '—'}</dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="flex items-center gap-2 text-slate-500">
                  <CalendarDays className="h-4 w-4 text-slate-400" /> Date of birth
                </dt>
                <dd className="text-right font-medium text-slate-800">
                  {student.dob ? formatDate(student.dob) : '—'}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="flex items-center gap-2 text-slate-500">
                  <UserRound className="h-4 w-4 text-slate-400" /> Gender
                </dt>
                <dd className="text-right font-medium capitalize text-slate-800">
                  {student.gender || '—'}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="flex items-center gap-2 text-slate-500">
                  <MapPin className="h-4 w-4 text-slate-400" /> Address
                </dt>
                <dd className="max-w-[60%] text-right font-medium text-slate-800">
                  {student.address || '—'}
                </dd>
              </div>
              <div className="border-t border-slate-100 pt-3.5">
                <dt className="flex items-center gap-2 text-slate-500">
                  <Users className="h-4 w-4 text-slate-400" /> Guardian
                </dt>
                <dd className="mt-1.5 font-medium text-slate-800">
                  {student.guardianName || '—'}
                  {student.guardianPhone ? (
                    <span className="mt-0.5 block text-xs font-normal text-slate-500">
                      {student.guardianPhone}
                    </span>
                  ) : null}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3 border-t border-slate-100 pt-3.5">
                <dt className="flex items-center gap-2 text-slate-500">
                  <GraduationCap className="h-4 w-4 text-slate-400" /> Department
                </dt>
                <dd className="max-w-[60%] text-right font-medium text-slate-800">
                  {student.department}
                  <span className="block text-xs font-normal text-slate-400">{departmentName}</span>
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="flex items-center gap-2 text-slate-500">
                  <CalendarDays className="h-4 w-4 text-slate-400" /> Admitted on
                </dt>
                <dd className="text-right font-medium text-slate-800">
                  {formatDate(student.admissionDate)}
                </dd>
              </div>
            </dl>
          </Card>

          <Card>
            <CardHeader title="Class teacher" subtitle="Assigned faculty mentor" icon={UserRound} />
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
                    <dt className="text-slate-500">Email</dt>
                    <dd className="truncate font-medium text-slate-800">
                      {classTeacher.user?.email || '—'}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-slate-500">Phone</dt>
                    <dd className="font-medium text-slate-800">{classTeacher.phone || '—'}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-slate-500">Office</dt>
                    <dd className="font-medium text-slate-800">{classTeacher.officeRoom || '—'}</dd>
                  </div>
                </dl>
              </div>
            ) : (
              <p className="px-5 pb-6 pt-4 text-sm text-slate-500 sm:px-6">
                No class teacher assigned.
              </p>
            )}
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader
              title="Attendance summary"
              subtitle="Overall and subject-wise attendance across all subjects"
              icon={CalendarCheck}
            />
            <div className="grid gap-6 px-5 pb-6 pt-4 sm:px-6 lg:grid-cols-[220px_1fr]">
              <div>
                <AttendanceDonut
                  present={summary.present}
                  absent={summary.absent}
                  percentage={summary.percentage}
                  size={170}
                />
                <div className="mt-4 grid grid-cols-2 gap-2.5 text-center">
                  <div className="rounded-xl bg-emerald-50/70 px-3 py-2.5">
                    <p className="text-[11px] font-medium text-emerald-700">Present</p>
                    <p className="mt-0.5 text-base font-bold text-slate-900">{summary.present}</p>
                  </div>
                  <div className="rounded-xl bg-rose-50/70 px-3 py-2.5">
                    <p className="text-[11px] font-medium text-rose-700">Absent</p>
                    <p className="mt-0.5 text-base font-bold text-slate-900">{summary.absent}</p>
                  </div>
                </div>
              </div>
              {bySubject.length ? (
                <div className="space-y-4">
                  {bySubject.map((subject) => {
                    const tone = attendanceTone(subject.percentage);
                    return (
                      <div key={subject.subjectId}>
                        <div className="mb-1.5 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-slate-800">
                              {subject.name}
                            </p>
                            <p className="text-xs text-slate-400">
                              {subject.code} · {subject.present}/{subject.total} classes
                            </p>
                          </div>
                          <span className={`shrink-0 text-sm font-semibold ${tone.text}`}>
                            {subject.percentage}%
                          </span>
                        </div>
                        <ProgressBar value={subject.percentage} color={tone.bar} size="sm" />
                      </div>
                    );
                  })}
                </div>
              ) : (
                <EmptyState
                  icon={CalendarCheck}
                  title="No attendance recorded"
                  description="Attendance for this student will appear once classes are marked."
                />
              )}
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Academic results"
              subtitle="Semester-wise marks, grades and SGPA"
              icon={BookOpen}
              action={
                semesters.length ? (
                  <Tabs
                    tabs={semesters.map((s) => ({ key: String(s.semester), label: `Sem ${s.semester}` }))}
                    value={String(selected?.semester)}
                    onChange={(value) => setSelectedSemester(Number(value))}
                  />
                ) : null
              }
            />
            {semesters.length && selected ? (
              <>
                <div className="flex flex-wrap items-center gap-2.5 px-5 pb-1 pt-4 sm:px-6">
                  <Badge variant="info">SGPA {Number(selected.sgpa).toFixed(2)}</Badge>
                  <Badge variant="neutral">{selected.totalCredits} registered credits</Badge>
                  <Badge
                    variant={selected.earnedCredits === selected.totalCredits ? 'success' : 'warning'}
                  >
                    {selected.earnedCredits} credits earned
                  </Badge>
                </div>
                <div className="overflow-x-auto px-5 pb-5 pt-2 sm:px-6 scrollbar-thin">
                  <table className="w-full min-w-[520px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                        <th className="pb-3 pt-2 font-semibold">Subject</th>
                        <th className="pb-3 pt-2 text-center font-semibold">Credits</th>
                        <th className="pb-3 pt-2 text-center font-semibold">Marks</th>
                        <th className="pb-3 pt-2 text-center font-semibold">Grade</th>
                        <th className="pb-3 pt-2 text-right font-semibold">Grade point</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {selected.results.map((result) => (
                        <tr key={result._id} className="transition-colors hover:bg-slate-50/60">
                          <td className="py-3 pr-4">
                            <p className="font-medium text-slate-800">{result.subject.name}</p>
                            <p className="text-xs text-slate-400">{result.subject.code}</p>
                          </td>
                          <td className="py-3 text-center text-slate-600">{result.credits}</td>
                          <td className="py-3 text-center text-slate-600">
                            {result.marksObtained}
                            <span className="text-slate-400"> / {result.maxMarks}</span>
                          </td>
                          <td className="py-3 text-center">
                            <Badge variant={GRADE_VARIANTS[result.grade] || 'neutral'}>
                              {result.grade}
                            </Badge>
                          </td>
                          <td className="py-3 text-right font-semibold text-slate-800">
                            {result.gradePoint}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <EmptyState
                icon={GraduationCap}
                title="No results published yet"
                description="Results for this student will appear here once they are uploaded."
              />
            )}
          </Card>

          <Card>
            <CardHeader title="Grade scale" subtitle="10-point grading system" icon={Award} />
            <div className="grid gap-x-8 px-5 pb-6 pt-3 sm:grid-cols-2 sm:px-6">
              {GRADE_SCALE.map((item) => (
                <div
                  key={item.grade}
                  className="flex items-center justify-between gap-3 border-b border-slate-100 py-2.5 last:border-0"
                >
                  <Badge variant={GRADE_VARIANTS[item.grade] || 'neutral'}>{item.grade}</Badge>
                  <span className="flex-1 text-sm text-slate-500">{item.range}%</span>
                  <span className="text-sm font-semibold text-slate-800">{item.point} pts</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default TeacherStudentDetail;
