import { useCallback, useEffect, useState } from 'react';
import { CalendarCheck, CalendarX, CheckCircle2, XCircle, Filter, X } from 'lucide-react';
import { attendanceService } from '../../services/attendanceService.js';
import PageHeader from '../../components/ui/PageHeader.jsx';
import StatCard from '../../components/dashboard/StatCard.jsx';
import { Card, CardHeader } from '../../components/ui/Card.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import ProgressBar from '../../components/ui/ProgressBar.jsx';
import Pagination from '../../components/ui/Pagination.jsx';
import Button from '../../components/ui/Button.jsx';
import { Select, default as Input } from '../../components/ui/Input.jsx';
import AreaTrendChart from '../../components/charts/AreaTrendChart.jsx';
import { attendanceTone, formatDate, formatMonth } from '../../utils/format.js';
import { ATTENDANCE_STATUS_META } from '../../utils/constants.js';

const StudentAttendance = () => {
  const [data, setData] = useState(null);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ subjectId: '', month: '', page: 1 });
  const [tableLoading, setTableLoading] = useState(false);

  const load = useCallback(async (currentFilters, initial = false) => {
    if (initial) setLoading(true);
    else setTableLoading(true);
    setError('');
    try {
      const params = { page: currentFilters.page, limit: 10 };
      if (currentFilters.subjectId) params.subjectId = currentFilters.subjectId;
      if (currentFilters.month) params.month = currentFilters.month;
      const res = await attendanceService.mine(params);
      setData(res.data);
      setMeta(res.meta);
    } catch (err) {
      setError(err.message || 'Unable to load attendance');
    } finally {
      setLoading(false);
      setTableLoading(false);
    }
  }, []);

  useEffect(() => {
    load(filters, true);
  }, [filters, load]);

  const updateFilter = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value, page: 1 }));
  };

  const hasFilters = Boolean(filters.subjectId || filters.month);

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-7 w-44" />
          <Skeleton className="h-4 w-72" />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <StatCard key={i} loading />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="p-6 lg:col-span-2">
            <Skeleton className="h-5 w-48" />
            <div className="mt-6 space-y-5">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          </Card>
          <Card className="p-6">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="mt-6 h-52 w-full" />
          </Card>
        </div>
        <Card className="p-6">
          <Skeleton className="h-5 w-44" />
          <div className="mt-5 space-y-3">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        </Card>
      </div>
    );
  }

  if (error && !data) {
    return (
      <Card>
        <ErrorState message={error} onRetry={() => load(filters, true)} />
      </Card>
    );
  }

  const { summary, bySubject, monthlyOverview, records } = data;
  const tone = attendanceTone(summary.percentage);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance"
        description="Track your overall and subject-wise attendance with monthly trends."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Overall attendance"
          value={`${summary.percentage}%`}
          hint="Minimum 75% is recommended"
          icon={CalendarCheck}
          tone={summary.percentage >= 75 ? 'emerald' : summary.percentage >= 60 ? 'amber' : 'rose'}
        />
        <StatCard
          label="Classes attended"
          value={summary.present}
          hint={`Out of ${summary.total} recorded classes`}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label="Classes missed"
          value={summary.absent}
          hint={summary.absent === 0 ? 'Perfect attendance so far' : 'Attend regularly to improve'}
          icon={XCircle}
          tone={summary.absent === 0 ? 'emerald' : 'rose'}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Subject-wise attendance"
            subtitle="Percentage per subject across all recorded classes"
            icon={CalendarCheck}
          />
          {bySubject.length ? (
            <div className="space-y-5 px-5 pb-6 pt-4 sm:px-6">
              {bySubject.map((subject) => {
                const subjectTone = attendanceTone(subject.percentage);
                return (
                  <div key={subject.subjectId}>
                    <div className="mb-1.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-800">{subject.name}</p>
                        <p className="text-xs text-slate-400">
                          {subject.code} · {subject.present} present · {subject.absent} absent ·{' '}
                          {subject.total} total
                        </p>
                      </div>
                      <Badge variant={subjectTone.badge}>{subject.percentage}%</Badge>
                    </div>
                    <ProgressBar value={subject.percentage} color={subjectTone.bar} size="sm" />
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={CalendarX}
              title="No attendance yet"
              description="Attendance will be visible once your teachers start marking classes."
            />
          )}
        </Card>

        <Card>
          <CardHeader title="Monthly overview" subtitle="Attendance percentage by month" icon={CalendarCheck} />
          <div className="px-3 pb-4 pt-2 sm:px-4">
            {monthlyOverview.length ? (
              <AreaTrendChart
                data={monthlyOverview.map((m) => ({
                  label: formatMonth(m.month),
                  percentage: m.percentage,
                }))}
                xKey="label"
                yKey="percentage"
                domain={[0, 100]}
                ticks={[0, 25, 50, 75, 100]}
                gradientId="monthlyAttendanceFill"
                color="#0ea5e9"
                height={230}
              />
            ) : (
              <EmptyState
                icon={CalendarCheck}
                title="No monthly data"
                description="Monthly trends will appear here."
              />
            )}
          </div>
          <div className="border-t border-slate-100 px-5 py-3.5 text-xs text-slate-500 sm:px-6">
            Overall standing:{' '}
            <span className={`font-semibold ${tone.text}`}>{summary.percentage}%</span> across{' '}
            {summary.total} classes
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Attendance records"
          subtitle="Day-by-day log of your marked attendance"
          icon={CalendarX}
          action={
            hasFilters ? (
              <Button
                variant="ghost"
                size="sm"
                icon={X}
                onClick={() => setFilters({ subjectId: '', month: '', page: 1 })}
              >
                Clear filters
              </Button>
            ) : null
          }
        />
        <div className="flex flex-wrap items-end gap-3 px-5 pb-2 pt-4 sm:px-6">
          <Select
            label="Subject"
            className="w-full sm:w-64"
            value={filters.subjectId}
            onChange={(e) => updateFilter('subjectId', e.target.value)}
          >
            <option value="">All subjects</option>
            {bySubject.map((subject) => (
              <option key={subject.subjectId} value={subject.subjectId}>
                {subject.name} ({subject.code})
              </option>
            ))}
          </Select>
          <Input
            label="Month"
            type="month"
            className="w-full sm:w-48"
            value={filters.month}
            onChange={(e) => updateFilter('month', e.target.value)}
          />
          {tableLoading && (
            <span className="flex items-center gap-1.5 pb-3 text-xs text-slate-400">
              <Filter className="h-3.5 w-3.5 animate-pulse" /> Updating...
            </span>
          )}
        </div>

        {error && (
          <p className="mx-5 mt-2 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-600 sm:mx-6">{error}</p>
        )}

        {tableLoading && !records?.length ? (
          <div className="space-y-3 px-5 py-5 sm:px-6">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : records.length ? (
          <div className="overflow-x-auto px-5 pb-2 pt-2 sm:px-6 scrollbar-thin">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                  <th className="pb-3 pt-2 font-semibold">Date</th>
                  <th className="pb-3 pt-2 font-semibold">Subject</th>
                  <th className="pb-3 pt-2 font-semibold">Status</th>
                  <th className="pb-3 pt-2 font-semibold">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {records.map((record) => {
                  const statusMeta = ATTENDANCE_STATUS_META[record.status];
                  return (
                    <tr key={record._id} className="transition-colors hover:bg-slate-50/60">
                      <td className="py-3.5 pr-4 text-slate-700">
                        {formatDate(record.date, { weekday: 'short' })}
                      </td>
                      <td className="py-3.5 pr-4">
                        <p className="font-medium text-slate-800">{record.subject?.name || '—'}</p>
                        <p className="text-xs text-slate-400">{record.subject?.code}</p>
                      </td>
                      <td className="py-3.5 pr-4">
                        <Badge variant={statusMeta?.variant || 'neutral'} dot>
                          {statusMeta?.label || record.status}
                        </Badge>
                      </td>
                      <td className="py-3.5 text-slate-500">{record.remarks || '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={CalendarX}
            title="No attendance records found"
            description={
              hasFilters
                ? 'No records match the selected filters. Try changing the subject or month.'
                : 'Attendance records will appear here once classes are marked.'
            }
          />
        )}

        {meta && records.length > 0 && (
          <Pagination
            meta={meta}
            onPageChange={(page) => setFilters((prev) => ({ ...prev, page }))}
          />
        )}
      </Card>
    </div>
  );
};

export default StudentAttendance;
