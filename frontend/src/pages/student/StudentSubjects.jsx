import { useCallback, useEffect, useState } from 'react';
import { BookOpen, Layers, Users, Mail, GraduationCap } from 'lucide-react';
import { subjectService } from '../../services/subjectService.js';
import { useAuth } from '../../hooks/useAuth.js';
import PageHeader from '../../components/ui/PageHeader.jsx';
import StatCard from '../../components/dashboard/StatCard.jsx';
import { Card } from '../../components/ui/Card.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Avatar from '../../components/ui/Avatar.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { DEPARTMENT_NAMES } from '../../utils/constants.js';

const StudentSubjects = () => {
  const { profile } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await subjectService.list({ limit: 100 });
      setSubjects(res.data);
    } catch (err) {
      setError(err.message || 'Unable to load subjects');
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
        <div className="grid gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <StatCard key={i} loading />
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Card key={i} className="p-5">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="mt-3 h-5 w-3/4" />
              <Skeleton className="mt-2 h-4 w-full" />
              <Skeleton className="mt-5 h-10 w-full" />
            </Card>
          ))}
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

  const totalCredits = subjects.reduce((sum, subject) => sum + subject.credits, 0);
  const facultyCount = new Set(
    subjects.map((subject) => subject.teacher?._id).filter(Boolean)
  ).size;
  const semester = profile?.semester;
  const department = profile?.department;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Subjects"
        description={`Subjects offered in your current semester${semester ? ` (Semester ${semester}${department ? ` · ${department}` : ''})` : ''}.`}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Subjects"
          value={subjects.length}
          hint={semester ? `Semester ${semester} curriculum` : 'Current semester'}
          icon={BookOpen}
          tone="indigo"
        />
        <StatCard
          label="Total credits"
          value={totalCredits}
          hint="Registered credits this semester"
          icon={Layers}
          tone="sky"
        />
        <StatCard
          label="Faculty"
          value={facultyCount}
          hint="Teaching your subjects"
          icon={Users}
          tone="violet"
        />
      </div>

      {subjects.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {subjects.map((subject) => {
            const teacher = subject.teacher;
            return (
              <Card key={subject._id} className="flex flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <Badge variant="info">{subject.code}</Badge>
                  <Badge variant="neutral">{subject.credits} credits</Badge>
                </div>
                <h3 className="mt-3 text-base font-semibold text-slate-900">{subject.name}</h3>
                <p className="mt-1 text-xs text-slate-400">
                  {subject.department}
                  {DEPARTMENT_NAMES[subject.department] ? ` · ${DEPARTMENT_NAMES[subject.department]}` : ''}
                  {' · '}Semester {subject.semester}
                </p>
                {subject.description && (
                  <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-slate-600">
                    {subject.description}
                  </p>
                )}

                <div className="mt-auto pt-5">
                  <div className="flex items-center gap-3 border-t border-slate-100 pt-4">
                    {teacher ? (
                      <>
                        <Avatar name={teacher.user?.name || 'Faculty'} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-800">
                            {teacher.user?.name || 'Faculty'}
                          </p>
                          <p className="truncate text-xs text-slate-500">
                            {teacher.designation || 'Faculty'}
                            {teacher.user?.email ? (
                              <>
                                {' · '}
                                <a
                                  href={`mailto:${teacher.user.email}`}
                                  className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-700"
                                >
                                  <Mail className="h-3 w-3" />
                                  {teacher.user.email}
                                </a>
                              </>
                            ) : null}
                          </p>
                        </div>
                      </>
                    ) : (
                      <p className="flex items-center gap-2 text-sm text-slate-500">
                        <GraduationCap className="h-4 w-4 text-slate-400" />
                        Faculty not assigned yet
                      </p>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <EmptyState
            icon={BookOpen}
            title="No subjects found"
            description="Subjects for your current semester will be listed here once they are assigned."
          />
        </Card>
      )}
    </div>
  );
};

export default StudentSubjects;
