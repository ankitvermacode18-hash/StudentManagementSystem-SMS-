import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CalendarCheck,
  CheckCircle2,
  XCircle,
  Save,
  Users,
  History,
  BarChart3,
  X,
  Filter,
  AlertTriangle,
  ClipboardCheck,
  ListChecks,
  RefreshCw,
} from 'lucide-react';
import { subjectService } from '../../services/subjectService.js';
import { attendanceService } from '../../services/attendanceService.js';
import { useToast } from '../../hooks/useToast.js';
import PageHeader from '../../components/ui/PageHeader.jsx';
import { Card, CardHeader } from '../../components/ui/Card.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Input, { Select } from '../../components/ui/Input.jsx';
import Tabs from '../../components/ui/Tabs.jsx';
import Pagination from '../../components/ui/Pagination.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import ProgressBar from '../../components/ui/ProgressBar.jsx';
import { attendanceTone, formatDate, todayNoonIso, toDateInput } from '../../utils/format.js';
import { ATTENDANCE_STATUS_META } from '../../utils/constants.js';

const TABS = [
  { key: 'mark', label: 'Mark attendance' },
  { key: 'history', label: 'History' },
  { key: 'summary', label: 'Summary' },
];

const TeacherAttendance = () => {
  const toast = useToast();
  const [searchParams] = useSearchParams();

  const [tab, setTab] = useState(() => {
    const requested = searchParams.get('tab');
    return TABS.some((t) => t.key === requested) ? requested : 'mark';
  });
  const [subjects, setSubjects] = useState([]);
  const [subjectsLoading, setSubjectsLoading] = useState(true);
  const [subjectsError, setSubjectsError] = useState('');
  const [subjectId, setSubjectId] = useState(() => searchParams.get('subjectId') || '');

  const [dateStr, setDateStr] = useState(() => toDateInput());
  const [sheet, setSheet] = useState(null);
  const [sheetLoading, setSheetLoading] = useState(false);
  const [sheetError, setSheetError] = useState('');
  const [rows, setRows] = useState([]);
  const [saving, setSaving] = useState(false);

  const [historyFilters, setHistoryFilters] = useState({
    subjectId: '',
    month: '',
    status: '',
    page: 1,
  });
  const [historyRecords, setHistoryRecords] = useState([]);
  const [historyMeta, setHistoryMeta] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [statsError, setStatsError] = useState('');

  const today = toDateInput();

  const loadSubjects = useCallback(async () => {
    setSubjectsLoading(true);
    setSubjectsError('');
    try {
      const res = await subjectService.list({ limit: 100 });
      setSubjects(res.data);
      setSubjectId((prev) => {
        if (prev && res.data.some((s) => s._id === prev)) return prev;
        return res.data[0]?._id || '';
      });
    } catch (err) {
      setSubjectsError(err.message || 'Unable to load your subjects');
    } finally {
      setSubjectsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSubjects();
  }, [loadSubjects]);

  const loadClassSheet = useCallback(async () => {
    if (!subjectId || !dateStr) return;
    setSheetLoading(true);
    setSheetError('');
    try {
      const res = await attendanceService.classSheet({ subjectId, date: dateStr });
      setSheet(res.data);
      setRows(
        res.data.students.map((student) => ({
          ...student,
          status: student.status || 'present',
          remarks: student.remarks || '',
        }))
      );
    } catch (err) {
      setSheet(null);
      setRows([]);
      setSheetError(err.message || 'Unable to load the class list');
    } finally {
      setSheetLoading(false);
    }
  }, [subjectId, dateStr]);

  const sheetKey = `${subjectId}|${dateStr}`;
  const lastSheetKey = useRef('');

  useEffect(() => {
    if (tab !== 'mark') return;
    if (!subjectId || !dateStr) return;
    if (lastSheetKey.current === sheetKey && sheet) return;
    lastSheetKey.current = sheetKey;
    loadClassSheet();
  }, [tab, subjectId, dateStr, sheetKey, sheet, loadClassSheet]);

  const loadHistory = useCallback(async (filters) => {
    setHistoryLoading(true);
    setHistoryError('');
    try {
      const params = { page: filters.page, limit: 10 };
      if (filters.subjectId) params.subjectId = filters.subjectId;
      if (filters.month) params.month = filters.month;
      if (filters.status) params.status = filters.status;
      const res = await attendanceService.list(params);
      setHistoryRecords(res.data);
      setHistoryMeta(res.meta);
    } catch (err) {
      setHistoryError(err.message || 'Unable to load attendance history');
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    if (tab === 'history') loadHistory(historyFilters);
  }, [tab, historyFilters, loadHistory]);

  const loadStats = useCallback(async (id) => {
    if (!id) return;
    setStatsLoading(true);
    setStatsError('');
    try {
      const res = await attendanceService.subjectStats(id);
      setStats(res.data);
    } catch (err) {
      setStats(null);
      setStatsError(err.message || 'Unable to load attendance summary');
    } finally {
      setStatsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (tab === 'summary' && subjectId) loadStats(subjectId);
  }, [tab, subjectId, loadStats]);

  const setRowStatus = (studentId, status) => {
    setRows((prev) => prev.map((r) => (r.studentId === studentId ? { ...r, status } : r)));
  };

  const setRowRemarks = (studentId, remarks) => {
    setRows((prev) => prev.map((r) => (r.studentId === studentId ? { ...r, remarks } : r)));
  };

  const markAll = (status) => {
    setRows((prev) => prev.map((r) => ({ ...r, status })));
  };

  const presentCount = rows.filter((r) => r.status === 'present').length;
  const absentCount = rows.length - presentCount;

  const handleSave = async () => {
    if (!subjectId || !rows.length) return;
    setSaving(true);
    try {
      const res = await attendanceService.mark({
        subjectId,
        date: todayNoonIso(dateStr),
        records: rows.map((row) => {
          const record = { studentId: row.studentId, status: row.status };
          if (row.remarks.trim()) record.remarks = row.remarks.trim();
          return record;
        }),
      });
      toast.success(res.message || 'Attendance saved successfully');
      lastSheetKey.current = sheetKey;
      await loadClassSheet();
    } catch (err) {
      if (err.errors?.length) {
        toast.error(err.errors[0].message || err.message || 'Unable to save attendance');
      } else {
        toast.error(err.message || 'Unable to save attendance');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleHistoryFilter = (field, value) => {
    setHistoryFilters((prev) => ({ ...prev, [field]: value, page: 1 }));
  };

  const historyHasFilters = Boolean(
    historyFilters.subjectId || historyFilters.month || historyFilters.status
  );

  const handleToggleRecord = async (record) => {
    const nextStatus = record.status === 'present' ? 'absent' : 'present';
    setUpdatingId(record._id);
    try {
      const res = await attendanceService.update(record._id, { status: nextStatus });
      toast.success(res.message || 'Attendance updated');
      await loadHistory(historyFilters);
    } catch (err) {
      toast.error(err.message || 'Unable to update attendance');
    } finally {
      setUpdatingId(null);
    }
  };

  const selectedSubject = subjects.find((s) => s._id === subjectId);

  if (subjectsLoading) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-7 w-52" />
          <Skeleton className="h-4 w-80" />
        </div>
        <Skeleton className="h-10 w-96 max-w-full rounded-xl" />
        <Card className="p-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
          <div className="mt-6 space-y-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        </Card>
      </div>
    );
  }

  if (subjectsError) {
    return (
      <Card>
        <ErrorState message={subjectsError} onRetry={loadSubjects} />
      </Card>
    );
  }

  if (!subjects.length) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Attendance"
          description="Mark daily attendance for your classes and review past records."
        />
        <Card>
          <EmptyState
            icon={CalendarCheck}
            title="No subjects assigned"
            description="Attendance can be marked once subjects are assigned to you. Contact the administration if this seems wrong."
          />
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance"
        description="Mark daily attendance for your classes and review past records."
      />

      <Tabs tabs={TABS} value={tab} onChange={setTab} />

      {tab === 'mark' && (
        <Card>
          <CardHeader
            title="Mark attendance"
            subtitle="Select a subject and date, then mark each student present or absent."
            icon={ClipboardCheck}
          />

          <div className="flex flex-wrap items-end gap-3 px-5 pt-4 sm:px-6">
            <Select
              label="Subject"
              className="w-full sm:w-80"
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
            >
              {subjects.map((subject) => (
                <option key={subject._id} value={subject._id}>
                  {subject.name} ({subject.code}) · Sem {subject.semester}
                </option>
              ))}
            </Select>
            <Input
              label="Date"
              type="date"
              className="w-full sm:w-48"
              value={dateStr}
              max={today}
              onChange={(e) => setDateStr(e.target.value)}
            />
            {selectedSubject && (
              <div className="hidden pb-2.5 text-xs text-slate-400 sm:block">
                {selectedSubject.department} · Semester {selectedSubject.semester} ·{' '}
                {selectedSubject.credits} credits
              </div>
            )}
          </div>

          {sheetLoading ? (
            <div className="space-y-3 px-5 py-6 sm:px-6">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-11 w-full" />
              ))}
            </div>
          ) : sheetError ? (
            <ErrorState
              message={sheetError}
              onRetry={() => {
                lastSheetKey.current = sheetKey;
                loadClassSheet();
              }}
            />
          ) : !dateStr ? (
            <EmptyState
              icon={CalendarCheck}
              title="Pick a date"
              description="Choose a date to load the class list for attendance."
            />
          ) : rows.length ? (
            <>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:px-6">
                <div className="flex flex-wrap items-center gap-2.5">
                  <Badge variant="neutral">
                    <Users className="h-3.5 w-3.5" /> {rows.length} students
                  </Badge>
                  <Badge variant="success" dot>
                    Present: {presentCount}
                  </Badge>
                  <Badge variant="danger" dot>
                    Absent: {absentCount}
                  </Badge>
                  {sheet?.marked ? (
                    <Badge variant="info">Already marked · editing</Badge>
                  ) : (
                    <Badge variant="warning">Not marked yet</Badge>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={CheckCircle2}
                    onClick={() => markAll('present')}
                  >
                    All present
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={XCircle}
                    onClick={() => markAll('absent')}
                  >
                    All absent
                  </Button>
                </div>
              </div>

              {sheet?.marked && (
                <div className="mx-5 mb-2 flex items-start gap-2 rounded-lg bg-sky-50 px-3.5 py-2.5 text-xs leading-relaxed text-sky-700 sm:mx-6">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  Attendance for {formatDate(sheet.date, { weekday: 'long' })} has already been
                  recorded. Saving will update the existing records.
                </div>
              )}

              <div className="overflow-x-auto px-5 pb-2 pt-2 sm:px-6 scrollbar-thin">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                      <th className="w-10 pb-3 pt-1 font-semibold">#</th>
                      <th className="pb-3 pt-1 font-semibold">Student</th>
                      <th className="pb-3 pt-1 font-semibold">Enrollment</th>
                      <th className="pb-3 pt-1 text-center font-semibold">Status</th>
                      <th className="pb-3 pt-1 pl-4 font-semibold">Remarks (optional)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {rows.map((row, index) => (
                      <tr key={row.studentId} className="transition-colors hover:bg-slate-50/60">
                        <td className="py-3 pr-2 text-xs text-slate-400">{index + 1}</td>
                        <td className="py-3 pr-4">
                          <p className="font-medium text-slate-800">{row.name}</p>
                          <p className="text-xs text-slate-400">{row.email}</p>
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs text-slate-600">
                          {row.enrollmentNo}
                        </td>
                        <td className="py-3 text-center">
                          <div className="inline-flex items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                            <button
                              type="button"
                              onClick={() => setRowStatus(row.studentId, 'present')}
                              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                                row.status === 'present'
                                  ? 'bg-emerald-600 text-white shadow-sm'
                                  : 'text-slate-500 hover:bg-white hover:text-emerald-700'
                              }`}
                              aria-pressed={row.status === 'present'}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" /> Present
                            </button>
                            <button
                              type="button"
                              onClick={() => setRowStatus(row.studentId, 'absent')}
                              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                                row.status === 'absent'
                                  ? 'bg-rose-600 text-white shadow-sm'
                                  : 'text-slate-500 hover:bg-white hover:text-rose-700'
                              }`}
                              aria-pressed={row.status === 'absent'}
                            >
                              <XCircle className="h-3.5 w-3.5" /> Absent
                            </button>
                          </div>
                        </td>
                        <td className="py-3 pl-4">
                          <input
                            type="text"
                            maxLength={150}
                            value={row.remarks}
                            onChange={(e) => setRowRemarks(row.studentId, e.target.value)}
                            placeholder="e.g. Medical leave"
                            className="w-full min-w-[160px] rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 placeholder-slate-400 transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:px-6">
                <p className="text-xs text-slate-500">
                  {sheet?.marked
                    ? 'Existing records will be updated when you save.'
                    : 'Unmarked students default to present. Review and save.'}
                </p>
                <Button icon={Save} loading={saving} onClick={handleSave}>
                  {sheet?.marked ? 'Update attendance' : 'Save attendance'}
                </Button>
              </div>
            </>
          ) : (
            <EmptyState
              icon={Users}
              title="No students in this class"
              description="There are no students enrolled in this subject's class yet."
            />
          )}
        </Card>
      )}

      {tab === 'history' && (
        <Card>
          <CardHeader
            title="Attendance history"
            subtitle="All attendance records you have marked, newest first."
            icon={History}
            action={
              historyHasFilters ? (
                <Button
                  variant="ghost"
                  size="sm"
                  icon={X}
                  onClick={() => setHistoryFilters({ subjectId: '', month: '', status: '', page: 1 })}
                >
                  Clear filters
                </Button>
              ) : null
            }
          />

          <div className="flex flex-wrap items-end gap-3 px-5 pt-4 sm:px-6">
            <Select
              label="Subject"
              className="w-full sm:w-64"
              value={historyFilters.subjectId}
              onChange={(e) => handleHistoryFilter('subjectId', e.target.value)}
            >
              <option value="">All subjects</option>
              {subjects.map((subject) => (
                <option key={subject._id} value={subject._id}>
                  {subject.name} ({subject.code})
                </option>
              ))}
            </Select>
            <Input
              label="Month"
              type="month"
              className="w-full sm:w-44"
              value={historyFilters.month}
              onChange={(e) => handleHistoryFilter('month', e.target.value)}
            />
            <Select
              label="Status"
              className="w-full sm:w-40"
              value={historyFilters.status}
              onChange={(e) => handleHistoryFilter('status', e.target.value)}
            >
              <option value="">All statuses</option>
              <option value="present">Present</option>
              <option value="absent">Absent</option>
            </Select>
            {historyLoading && (
              <span className="flex items-center gap-1.5 pb-3 text-xs text-slate-400">
                <Filter className="h-3.5 w-3.5 animate-pulse" /> Updating...
              </span>
            )}
          </div>

          {historyError && (
            <div className="px-5 pt-3 sm:px-6">
              <ErrorState message={historyError} onRetry={() => loadHistory(historyFilters)} />
            </div>
          )}

          {!historyError && historyLoading && !historyRecords.length ? (
            <div className="space-y-3 px-5 py-5 sm:px-6">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : !historyError && historyRecords.length ? (
            <div className="overflow-x-auto px-5 pb-2 pt-3 sm:px-6 scrollbar-thin">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                    <th className="pb-3 pt-1 font-semibold">Date</th>
                    <th className="pb-3 pt-1 font-semibold">Student</th>
                    <th className="pb-3 pt-1 font-semibold">Subject</th>
                    <th className="pb-3 pt-1 font-semibold">Status</th>
                    <th className="pb-3 pt-1 font-semibold">Remarks</th>
                    <th className="pb-3 pt-1 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {historyRecords.map((record) => {
                    const statusMeta = ATTENDANCE_STATUS_META[record.status];
                    const busy = updatingId === record._id;
                    return (
                      <tr key={record._id} className="transition-colors hover:bg-slate-50/60">
                        <td className="whitespace-nowrap py-3 pr-4 text-slate-600">
                          {formatDate(record.date, { weekday: 'short' })}
                        </td>
                        <td className="py-3 pr-4">
                          <p className="font-medium text-slate-800">
                            {record.student?.user?.name || '—'}
                          </p>
                          <p className="font-mono text-xs text-slate-400">
                            {record.student?.enrollmentNo}
                          </p>
                        </td>
                        <td className="py-3 pr-4">
                          <p className="text-slate-700">{record.subject?.name || '—'}</p>
                          <p className="text-xs text-slate-400">{record.subject?.code}</p>
                        </td>
                        <td className="py-3 pr-4">
                          <Badge variant={statusMeta?.variant || 'neutral'} dot>
                            {statusMeta?.label || record.status}
                          </Badge>
                        </td>
                        <td className="max-w-[180px] truncate py-3 pr-4 text-slate-500">
                          {record.remarks || '—'}
                        </td>
                        <td className="py-3 text-right">
                          <Button
                            size="sm"
                            variant={record.status === 'present' ? 'danger-soft' : 'success'}
                            loading={busy}
                            onClick={() => handleToggleRecord(record)}
                          >
                            {record.status === 'present' ? 'Mark absent' : 'Mark present'}
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : !historyError ? (
            <EmptyState
              icon={History}
              title="No attendance records found"
              description={
                historyHasFilters
                  ? 'No records match the selected filters. Try changing them.'
                  : 'Mark attendance for a class and your records will appear here.'
              }
            />
          ) : null}

          {historyMeta && historyRecords.length > 0 && (
            <Pagination
              meta={historyMeta}
              onPageChange={(page) => setHistoryFilters((prev) => ({ ...prev, page }))}
            />
          )}
        </Card>
      )}

      {tab === 'summary' && (
        <Card>
          <CardHeader
            title="Subject attendance summary"
            subtitle="Per-student attendance percentage for a subject."
            icon={BarChart3}
          />

          <div className="flex flex-wrap items-end gap-3 px-5 pt-4 sm:px-6">
            <Select
              label="Subject"
              className="w-full sm:w-80"
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
            >
              {subjects.map((subject) => (
                <option key={subject._id} value={subject._id}>
                  {subject.name} ({subject.code}) · Sem {subject.semester}
                </option>
              ))}
            </Select>
            <Button
              variant="secondary"
              icon={RefreshCw}
              onClick={() => loadStats(subjectId)}
              disabled={statsLoading}
            >
              Refresh
            </Button>
          </div>

          {statsLoading ? (
            <div className="space-y-4 px-5 py-6 sm:px-6">
              <div className="grid gap-4 sm:grid-cols-3">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} className="h-20 w-full" />
                ))}
              </div>
              {[0, 1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : statsError ? (
            <ErrorState message={statsError} onRetry={() => loadStats(subjectId)} />
          ) : stats ? (
            <>
              <div className="grid gap-4 px-5 pt-5 sm:grid-cols-3 sm:px-6">
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3.5">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <ListChecks className="h-3.5 w-3.5" /> Classes recorded
                  </p>
                  <p className="mt-1.5 text-2xl font-bold text-slate-900">{stats.overall.total}</p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-emerald-50/60 px-4 py-3.5">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Present marks
                  </p>
                  <p className="mt-1.5 text-2xl font-bold text-slate-900">{stats.overall.present}</p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-indigo-50/60 px-4 py-3.5">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-indigo-700">
                    <BarChart3 className="h-3.5 w-3.5" /> Overall attendance
                  </p>
                  <p className="mt-1.5 text-2xl font-bold text-slate-900">
                    {stats.overall.percentage}%
                  </p>
                </div>
              </div>

              {stats.students.length ? (
                <div className="mt-5 overflow-x-auto px-5 pb-6 pt-1 sm:px-6 scrollbar-thin">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                        <th className="pb-3 pt-2 font-semibold">Student</th>
                        <th className="pb-3 pt-2 text-center font-semibold">Classes</th>
                        <th className="pb-3 pt-2 text-center font-semibold">Present</th>
                        <th className="pb-3 pt-2 text-center font-semibold">Absent</th>
                        <th className="pb-3 pt-2 pl-4 font-semibold">Attendance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {stats.students.map((row) => {
                        const tone = attendanceTone(row.percentage);
                        return (
                          <tr key={row.studentId} className="transition-colors hover:bg-slate-50/60">
                            <td className="py-3 pr-4">
                              <p className="font-medium text-slate-800">{row.name}</p>
                              <p className="font-mono text-xs text-slate-400">{row.enrollmentNo}</p>
                            </td>
                            <td className="py-3 text-center text-slate-600">{row.total}</td>
                            <td className="py-3 text-center font-medium text-emerald-600">
                              {row.present}
                            </td>
                            <td className="py-3 text-center font-medium text-rose-600">
                              {row.total - row.present}
                            </td>
                            <td className="py-3 pl-4">
                              <div className="flex items-center gap-3">
                                <ProgressBar
                                  value={row.percentage}
                                  color={tone.bar}
                                  size="sm"
                                  className="max-w-[140px] flex-1"
                                />
                                <Badge variant={tone.badge}>{row.percentage}%</Badge>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  <p className="mt-3 text-xs text-slate-400">
                    Students below 75% attendance are highlighted in amber or red.
                  </p>
                </div>
              ) : (
                <EmptyState
                  icon={BarChart3}
                  title="No attendance recorded for this subject"
                  description="Mark attendance for this subject to see per-student statistics."
                  action={
                    <Button
                      icon={CalendarCheck}
                      onClick={() => {
                        setDateStr(today);
                        setTab('mark');
                      }}
                    >
                      Mark attendance
                    </Button>
                  }
                />
              )}
            </>
          ) : (
            <EmptyState
              icon={BarChart3}
              title="Select a subject"
              description="Choose a subject to view its attendance summary."
            />
          )}
        </Card>
      )}
    </div>
  );
};

export default TeacherAttendance;
