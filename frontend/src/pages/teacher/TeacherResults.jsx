import { useCallback, useEffect, useState } from 'react';
import {
  GraduationCap,
  Upload,
  Trash2,
  Users,
  CheckCircle2,
  TrendingUp,
  Award,
  AlertTriangle,
  RefreshCw,
  BookOpen,
} from 'lucide-react';
import { subjectService } from '../../services/subjectService.js';
import { resultService } from '../../services/resultService.js';
import { useToast } from '../../hooks/useToast.js';
import PageHeader from '../../components/ui/PageHeader.jsx';
import { Card, CardHeader } from '../../components/ui/Card.jsx';
import StatCard from '../../components/dashboard/StatCard.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Input, { Select } from '../../components/ui/Input.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { getGradeFromPercentage } from '../../utils/grades.js';
import { GRADE_VARIANTS } from '../../utils/constants.js';

const currentAcademicYear = () => {
  const now = new Date();
  const year = now.getFullYear();
  return now.getMonth() >= 5 ? `${year}-${year + 1}` : `${year - 1}-${year}`;
};

const buildSnapshot = (rows, maxMarks) =>
  JSON.stringify({ maxMarks, marks: rows.map((r) => [r.studentId, r.marks]) });

const TeacherResults = () => {
  const toast = useToast();
  const [subjects, setSubjects] = useState([]);
  const [subjectsLoading, setSubjectsLoading] = useState(true);
  const [subjectsError, setSubjectsError] = useState('');
  const [subjectId, setSubjectId] = useState('');

  const [sheet, setSheet] = useState(null);
  const [sheetLoading, setSheetLoading] = useState(false);
  const [sheetError, setSheetError] = useState('');
  const [rows, setRows] = useState([]);
  const [maxMarksInput, setMaxMarksInput] = useState('100');
  const [academicYear, setAcademicYear] = useState(currentAcademicYear);
  const [snapshot, setSnapshot] = useState('');
  const [rowErrors, setRowErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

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

  const loadSheet = useCallback(async (id) => {
    if (!id) return;
    setSheetLoading(true);
    setSheetError('');
    try {
      const res = await resultService.subjectSheet(id);
      const data = res.data;
      setSheet(data);
      const firstPublished = data.students.find((s) => s.result?.maxMarks);
      const defaultMax = firstPublished?.result?.maxMarks || 100;
      const maxStr = String(defaultMax);
      setMaxMarksInput(maxStr);
      const mapped = data.students.map((s) => ({
        studentId: s.studentId,
        name: s.name,
        email: s.email,
        enrollmentNo: s.enrollmentNo,
        section: s.section,
        result: s.result,
        marks: s.result ? String(s.result.marksObtained) : '',
      }));
      setRows(mapped);
      setSnapshot(buildSnapshot(mapped, maxStr));
      setRowErrors({});
    } catch (err) {
      setSheet(null);
      setRows([]);
      setSheetError(err.message || 'Unable to load the results sheet');
    } finally {
      setSheetLoading(false);
    }
  }, []);

  useEffect(() => {
    if (subjectId) loadSheet(subjectId);
  }, [subjectId, loadSheet]);

  const dirty = Boolean(rows.length) && buildSnapshot(rows, maxMarksInput) !== snapshot;
  const maxMarks = Number(maxMarksInput);
  const maxMarksValid = Number.isFinite(maxMarks) && maxMarks >= 1 && maxMarks <= 1000;

  const updateMarks = (studentId, value) => {
    setRows((prev) =>
      prev.map((row) => (row.studentId === studentId ? { ...row, marks: value } : row))
    );
    setRowErrors((prev) => {
      if (!prev[studentId]) return prev;
      const next = { ...prev };
      delete next[studentId];
      return next;
    });
  };

  const handlePublish = async () => {
    const errors = {};
    if (!maxMarksValid) {
      toast.error('Max marks must be between 1 and 1000');
      return;
    }
    if (academicYear.trim() && !/^\d{4}-\d{4}$/.test(academicYear.trim())) {
      toast.error('Academic year must be in the format YYYY-YYYY');
      return;
    }

    const entries = [];
    rows.forEach((row) => {
      const raw = row.marks.trim();
      if (raw === '') return;
      const marks = Number(raw);
      if (!Number.isFinite(marks) || marks < 0) {
        errors[row.studentId] = 'Enter a valid non-negative number';
      } else if (marks > maxMarks) {
        errors[row.studentId] = `Cannot exceed max marks (${maxMarks})`;
      } else {
        entries.push({ studentId: row.studentId, marksObtained: marks, maxMarks });
      }
    });

    if (Object.keys(errors).length) {
      setRowErrors(errors);
      toast.error('Please fix the highlighted marks before publishing');
      return;
    }
    if (!entries.length) {
      toast.error('Enter marks for at least one student');
      return;
    }

    setSaving(true);
    try {
      const payload = { subjectId, results: entries };
      if (academicYear.trim()) payload.academicYear = academicYear.trim();
      const res = await resultService.upload(payload);
      toast.success(res.message || 'Results published successfully');
      await loadSheet(subjectId);
    } catch (err) {
      if (err.errors?.length) {
        toast.error(err.errors[0].message || err.message || 'Unable to publish results');
      } else {
        toast.error(err.message || 'Unable to publish results');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget?.result?._id) return;
    setDeleting(true);
    try {
      const res = await resultService.remove(deleteTarget.result._id);
      toast.success(res.message || 'Result deleted successfully');
      setDeleteTarget(null);
      await loadSheet(subjectId);
    } catch (err) {
      toast.error(err.message || 'Unable to delete result');
    } finally {
      setDeleting(false);
    }
  };

  if (subjectsLoading) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-7 w-32" />
          <Skeleton className="h-4 w-80" />
        </div>
        <Card className="p-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
        </Card>
        <Card className="p-6">
          <div className="space-y-3">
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
          title="Results"
          description="Publish and update subject marks. Grades and grade points are calculated automatically."
        />
        <Card>
          <EmptyState
            icon={GraduationCap}
            title="No subjects assigned"
            description="Results can be managed once subjects are assigned to you."
          />
        </Card>
      </div>
    );
  }

  const savedRows = rows.filter((r) => r.result);
  const savedAverage = savedRows.length
    ? Math.round(
        (savedRows.reduce(
          (sum, r) => sum + (r.result.marksObtained / r.result.maxMarks) * 100,
          0
        ) /
          savedRows.length) *
          10
      ) / 10
    : 0;
  const passedCount = savedRows.filter((r) => r.result.grade !== 'F').length;
  const passRate = savedRows.length ? Math.round((passedCount / savedRows.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Results"
        description="Publish and update subject marks. Grades and grade points are calculated automatically."
      />

      <Card className="p-5">
        <div className="flex flex-wrap items-end gap-3">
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
            label="Academic year"
            className="w-full sm:w-40"
            placeholder="2026-2027"
            value={academicYear}
            onChange={(e) => setAcademicYear(e.target.value)}
          />
          <Input
            label="Max marks"
            type="number"
            min="1"
            max="1000"
            className="w-full sm:w-32"
            value={maxMarksInput}
            error={!maxMarksValid ? '1-1000' : undefined}
            onChange={(e) => setMaxMarksInput(e.target.value)}
          />
          <div className="flex flex-1 items-center justify-end gap-2 pb-1">
            {dirty && (
              <Badge variant="warning" dot>
                Unsaved changes
              </Badge>
            )}
          </div>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-slate-500">
          Enter marks obtained for each student (out of {maxMarksValid ? maxMarks : '—'}). Students
          left blank are skipped. Publishing creates new results and updates existing ones for this
          subject.
        </p>
      </Card>

      {sheetLoading ? (
        <Card className="p-6">
          <Skeleton className="h-5 w-44" />
          <div className="mt-5 space-y-3">
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        </Card>
      ) : sheetError ? (
        <Card>
          <ErrorState message={sheetError} onRetry={() => loadSheet(subjectId)} />
        </Card>
      ) : sheet ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Students"
              value={rows.length}
              hint={`${sheet.subject.department} · Semester ${sheet.subject.semester} · ${sheet.subject.credits} credits`}
              icon={Users}
              tone="indigo"
            />
            <StatCard
              label="Published results"
              value={savedRows.length}
              hint={
                rows.length - savedRows.length > 0
                  ? `${rows.length - savedRows.length} student${rows.length - savedRows.length === 1 ? '' : 's'} not published yet`
                  : 'All students have results'
              }
              icon={CheckCircle2}
              tone={savedRows.length === rows.length && rows.length > 0 ? 'emerald' : 'sky'}
            />
            <StatCard
              label="Class average"
              value={savedRows.length ? `${savedAverage}%` : '—'}
              hint="Based on published results"
              icon={TrendingUp}
              tone="violet"
            />
            <StatCard
              label="Pass rate"
              value={savedRows.length ? `${passRate}%` : '—'}
              hint={
                savedRows.length
                  ? `${passedCount} of ${savedRows.length} students passed`
                  : 'Publish results to see pass rate'
              }
              icon={Award}
              tone={savedRows.length && passRate < 100 ? 'amber' : 'emerald'}
            />
          </div>

          <Card>
            <CardHeader
              title="Marks entry"
              subtitle={`${sheet.subject.name} (${sheet.subject.code}) · Semester ${sheet.subject.semester}`}
              icon={BookOpen}
              action={
                <Button
                  variant="ghost"
                  size="sm"
                  icon={RefreshCw}
                  onClick={() => loadSheet(subjectId)}
                  disabled={saving}
                >
                  Reload sheet
                </Button>
              }
            />

            {rows.length ? (
              <>
                <div className="mt-4 overflow-x-auto border-t border-slate-100 scrollbar-thin">
                  <table className="w-full min-w-[760px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/60 text-xs uppercase tracking-wide text-slate-400">
                        <th className="px-5 py-3 font-semibold sm:px-6">Student</th>
                        <th className="px-3 py-3 font-semibold">Marks obtained</th>
                        <th className="px-3 py-3 text-center font-semibold">Percentage</th>
                        <th className="px-3 py-3 text-center font-semibold">Grade preview</th>
                        <th className="px-3 py-3 font-semibold">Status</th>
                        <th className="px-5 py-3 text-right font-semibold sm:px-6">Remove</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {rows.map((row) => {
                        const raw = row.marks.trim();
                        const marksNum = Number(raw);
                        const hasMarks = raw !== '' && Number.isFinite(marksNum) && maxMarksValid;
                        const percentage = hasMarks
                          ? Math.round((marksNum / maxMarks) * 10000) / 100
                          : null;
                        const gradeInfo =
                          percentage !== null ? getGradeFromPercentage(percentage) : null;
                        const originalMarks = row.result ? String(row.result.marksObtained) : '';
                        const rowDirty =
                          row.marks.trim() !== originalMarks ||
                          (row.result && maxMarksValid && maxMarks !== row.result.maxMarks);
                        const rowError = rowErrors[row.studentId];
                        return (
                          <tr key={row.studentId} className="transition-colors hover:bg-slate-50/60">
                            <td className="px-5 py-3 sm:px-6">
                              <p className="font-medium text-slate-800">{row.name}</p>
                              <p className="text-xs text-slate-400">
                                {row.enrollmentNo} · Section {row.section}
                              </p>
                            </td>
                            <td className="px-3 py-3">
                              <input
                                type="number"
                                min="0"
                                max={maxMarksValid ? maxMarks : undefined}
                                step="0.5"
                                value={row.marks}
                                onChange={(e) => updateMarks(row.studentId, e.target.value)}
                                placeholder="—"
                                aria-label={`Marks for ${row.name}`}
                                className={`w-28 rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 shadow-sm transition-colors focus:outline-none focus:ring-2 ${
                                  rowError
                                    ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                                    : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20'
                                }`}
                              />
                              {rowError && (
                                <p className="mt-1 text-xs font-medium text-rose-600">{rowError}</p>
                              )}
                            </td>
                            <td className="px-3 py-3 text-center text-slate-600">
                              {percentage !== null ? `${percentage}%` : '—'}
                            </td>
                            <td className="px-3 py-3 text-center">
                              {gradeInfo ? (
                                <Badge variant={GRADE_VARIANTS[gradeInfo.grade] || 'neutral'}>
                                  {gradeInfo.grade} · {gradeInfo.gradePoint} pts
                                </Badge>
                              ) : (
                                <span className="text-slate-300">—</span>
                              )}
                            </td>
                            <td className="px-3 py-3">
                              {row.result ? (
                                rowDirty ? (
                                  <Badge variant="warning" dot>
                                    Modified
                                  </Badge>
                                ) : (
                                  <Badge variant="success" dot>
                                    Published
                                  </Badge>
                                )
                              ) : raw !== '' ? (
                                <Badge variant="info" dot>
                                  Ready to publish
                                </Badge>
                              ) : (
                                <Badge variant="neutral">Not entered</Badge>
                              )}
                            </td>
                            <td className="px-5 py-3 text-right sm:px-6">
                              {row.result ? (
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(row)}
                                  className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                                  title="Delete published result"
                                  aria-label={`Delete result for ${row.name}`}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              ) : (
                                <span className="pr-2 text-slate-300">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:px-6">
                  <div>
                    <p className="text-xs text-slate-500">
                      Grade scale: O ≥ 90 · A+ ≥ 80 · A ≥ 70 · B+ ≥ 60 · B ≥ 50 · C ≥ 40 · F &lt; 40
                    </p>
                    {dirty && (
                      <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-amber-600">
                        <AlertTriangle className="h-3.5 w-3.5" /> You have unsaved changes in this
                        sheet.
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {dirty && (
                      <Button
                        variant="secondary"
                        onClick={() => loadSheet(subjectId)}
                        disabled={saving}
                      >
                        Discard changes
                      </Button>
                    )}
                    <Button icon={Upload} loading={saving} disabled={!dirty} onClick={handlePublish}>
                      Publish results
                    </Button>
                  </div>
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
        </>
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => (deleting ? null : setDeleteTarget(null))}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete published result"
        message={`Are you sure you want to delete the published result for ${deleteTarget?.name || 'this student'}? The student's SGPA and CGPA will be recalculated without this subject. This action cannot be undone.`}
        confirmLabel="Delete result"
      />
    </div>
  );
};

export default TeacherResults;
