import { useCallback, useEffect, useState } from 'react';
import { GraduationCap, TrendingUp, Layers, BookOpen, Award } from 'lucide-react';
import { resultService } from '../../services/resultService.js';
import PageHeader from '../../components/ui/PageHeader.jsx';
import StatCard from '../../components/dashboard/StatCard.jsx';
import { Card, CardHeader } from '../../components/ui/Card.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import Tabs from '../../components/ui/Tabs.jsx';
import BarSeriesChart from '../../components/charts/BarSeriesChart.jsx';
import { GRADE_SCALE, GRADE_VARIANTS } from '../../utils/constants.js';

const BAR_COLORS = ['#a5b4fc', '#818cf8', '#6366f1', '#4f46e5', '#4338ca', '#3730a3'];

const StudentResults = () => {
  const [transcript, setTranscript] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedSemester, setSelectedSemester] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await resultService.mine();
      setTranscript(res.data);
      const semesters = res.data.semesters;
      if (semesters.length) {
        setSelectedSemester(semesters[semesters.length - 1].semester);
      }
    } catch (err) {
      setError(err.message || 'Unable to load results');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-7 w-36" />
          <Skeleton className="h-4 w-72" />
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
            <Skeleton className="h-5 w-36" />
            <div className="mt-5 space-y-3">
              {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                <Skeleton key={i} className="h-7 w-full" />
              ))}
            </div>
          </Card>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <ErrorState message={error} onRetry={load} />
      </Card>
    );
  }

  if (!transcript || !transcript.semesters.length) {
    return (
      <div>
        <PageHeader
          title="Results"
          description="Semester-wise results, SGPA and CGPA — calculated automatically from your grades."
        />
        <Card>
          <EmptyState
            icon={GraduationCap}
            title="No results published yet"
            description="Your semester results will appear here as soon as they are published by your teachers."
          />
        </Card>
      </div>
    );
  }

  const { semesters, cgpa, totalCredits, earnedCredits, latestSGPA, latestSemester } = transcript;
  const selected = semesters.find((s) => s.semester === selectedSemester) || semesters[semesters.length - 1];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Results"
        description="Semester-wise results, SGPA and CGPA — calculated automatically from your grades."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Cumulative CGPA"
          value={Number(cgpa).toFixed(2)}
          hint={`Across ${semesters.length} semester${semesters.length > 1 ? 's' : ''}`}
          icon={GraduationCap}
          tone="indigo"
        />
        <StatCard
          label="Latest SGPA"
          value={Number(latestSGPA).toFixed(2)}
          hint={`Semester ${latestSemester}`}
          icon={TrendingUp}
          tone="emerald"
        />
        <StatCard
          label="Credits earned"
          value={`${earnedCredits} / ${totalCredits}`}
          hint="Earned vs registered credits"
          icon={Layers}
          tone="sky"
        />
        <StatCard
          label="Semesters on record"
          value={semesters.length}
          hint="Published semester results"
          icon={BookOpen}
          tone="violet"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="SGPA progression"
            subtitle="Semester Grade Point Average, on a 10-point scale"
            icon={TrendingUp}
          />
          <div className="px-3 pb-5 pt-3 sm:px-4">
            <BarSeriesChart
              data={semesters.map((s) => ({ label: `Sem ${s.semester}`, sgpa: s.sgpa }))}
              xKey="label"
              yKey="sgpa"
              domain={[0, 10]}
              ticks={[0, 2, 4, 6, 8, 10]}
              colors={BAR_COLORS}
              barSize={48}
              valueFormatter={(value) => `SGPA ${Number(value).toFixed(2)}`}
            />
          </div>
        </Card>

        <Card>
          <CardHeader title="Grade scale" subtitle="10-point grading system" icon={Award} />
          <div className="px-5 pb-6 pt-3 sm:px-6">
            <ul className="divide-y divide-slate-100">
              {GRADE_SCALE.map((item) => (
                <li key={item.grade} className="flex items-center justify-between gap-3 py-2.5">
                  <Badge variant={GRADE_VARIANTS[item.grade] || 'neutral'}>{item.grade}</Badge>
                  <span className="text-sm text-slate-500">{item.range}%</span>
                  <span className="w-14 text-right text-sm font-semibold text-slate-800">
                    {item.point} pts
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Semester results"
          subtitle="Subject-wise marks, grades and grade points"
          icon={BookOpen}
          action={
            <Tabs
              tabs={semesters.map((s) => ({ key: String(s.semester), label: `Sem ${s.semester}` }))}
              value={String(selected.semester)}
              onChange={(value) => setSelectedSemester(Number(value))}
            />
          }
        />

        <div className="flex flex-wrap items-center gap-2.5 px-5 pb-2 pt-4 sm:px-6">
          <Badge variant="info">SGPA {Number(selected.sgpa).toFixed(2)}</Badge>
          <Badge variant="neutral">{selected.totalCredits} registered credits</Badge>
          <Badge variant={selected.earnedCredits === selected.totalCredits ? 'success' : 'warning'}>
            {selected.earnedCredits} credits earned
          </Badge>
        </div>

        <div className="overflow-x-auto px-5 pb-5 pt-2 sm:px-6 scrollbar-thin">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                <th className="pb-3 pt-2 font-semibold">Subject</th>
                <th className="pb-3 pt-2 text-center font-semibold">Credits</th>
                <th className="pb-3 pt-2 text-center font-semibold">Marks</th>
                <th className="pb-3 pt-2 text-center font-semibold">Percentage</th>
                <th className="pb-3 pt-2 text-center font-semibold">Grade</th>
                <th className="pb-3 pt-2 text-right font-semibold">Grade point</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {selected.results.map((result) => (
                <tr key={result._id} className="transition-colors hover:bg-slate-50/60">
                  <td className="py-3.5 pr-4">
                    <p className="font-medium text-slate-800">{result.subject.name}</p>
                    <p className="text-xs text-slate-400">{result.subject.code}</p>
                  </td>
                  <td className="py-3.5 text-center text-slate-600">{result.credits}</td>
                  <td className="py-3.5 text-center text-slate-600">
                    {result.marksObtained}
                    <span className="text-slate-400"> / {result.maxMarks}</span>
                  </td>
                  <td className="py-3.5 text-center text-slate-600">{result.percentage}%</td>
                  <td className="py-3.5 text-center">
                    <Badge variant={GRADE_VARIANTS[result.grade] || 'neutral'}>{result.grade}</Badge>
                  </td>
                  <td className="py-3.5 text-right font-semibold text-slate-800">
                    {result.gradePoint}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

export default StudentResults;
