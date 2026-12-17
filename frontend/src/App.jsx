import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { useAuth } from './hooks/useAuth.js';
import ProtectedRoute from './routes/ProtectedRoute.jsx';
import PublicOnlyRoute from './routes/PublicOnlyRoute.jsx';
import AuthLayout from './layouts/AuthLayout.jsx';
import DashboardLayout from './layouts/DashboardLayout.jsx';
import FullPageLoader from './components/ui/FullPageLoader.jsx';

import LoginPage from './pages/auth/LoginPage.jsx';
import RegisterPage from './pages/auth/RegisterPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

import StudentDashboard from './pages/student/StudentDashboard.jsx';
import StudentAttendance from './pages/student/StudentAttendance.jsx';
import StudentResults from './pages/student/StudentResults.jsx';
import StudentAssignments from './pages/student/StudentAssignments.jsx';
import StudentFees from './pages/student/StudentFees.jsx';
import StudentSubjects from './pages/student/StudentSubjects.jsx';
import StudentProfile from './pages/student/StudentProfile.jsx';

import TeacherDashboard from './pages/teacher/TeacherDashboard.jsx';
import TeacherStudents from './pages/teacher/TeacherStudents.jsx';
import TeacherStudentDetail from './pages/teacher/TeacherStudentDetail.jsx';
import TeacherAttendance from './pages/teacher/TeacherAttendance.jsx';
import TeacherAssignments from './pages/teacher/TeacherAssignments.jsx';
import TeacherAssignmentSubmissions from './pages/teacher/TeacherAssignmentSubmissions.jsx';
import TeacherResults from './pages/teacher/TeacherResults.jsx';
import TeacherSubjects from './pages/teacher/TeacherSubjects.jsx';
import TeacherFees from './pages/teacher/TeacherFees.jsx';
import TeacherProfile from './pages/teacher/TeacherProfile.jsx';

const ScrollToTop = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
};

const HomeRedirect = () => {
  const { user, loading } = useAuth();

  if (loading) return <FullPageLoader />;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'teacher' ? '/teacher/dashboard' : '/student/dashboard'} replace />;
};

const App = () => (
  <BrowserRouter>
    <ScrollToTop />
    <ToastProvider>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<HomeRedirect />} />

          <Route element={<PublicOnlyRoute />}>
            <Route element={<AuthLayout />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>
          </Route>

          <Route
            path="/student"
            element={
              <ProtectedRoute allowedRoles={['student']}>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/student/dashboard" replace />} />
            <Route path="dashboard" element={<StudentDashboard />} />
            <Route path="attendance" element={<StudentAttendance />} />
            <Route path="results" element={<StudentResults />} />
            <Route path="assignments" element={<StudentAssignments />} />
            <Route path="fees" element={<StudentFees />} />
            <Route path="subjects" element={<StudentSubjects />} />
            <Route path="profile" element={<StudentProfile />} />
          </Route>

          <Route
            path="/teacher"
            element={
              <ProtectedRoute allowedRoles={['teacher']}>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/teacher/dashboard" replace />} />
            <Route path="dashboard" element={<TeacherDashboard />} />
            <Route path="students" element={<TeacherStudents />} />
            <Route path="students/:id" element={<TeacherStudentDetail />} />
            <Route path="attendance" element={<TeacherAttendance />} />
            <Route path="assignments" element={<TeacherAssignments />} />
            <Route path="assignments/:id/submissions" element={<TeacherAssignmentSubmissions />} />
            <Route path="results" element={<TeacherResults />} />
            <Route path="subjects" element={<TeacherSubjects />} />
            <Route path="fees" element={<TeacherFees />} />
            <Route path="profile" element={<TeacherProfile />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AuthProvider>
    </ToastProvider>
  </BrowserRouter>
);

export default App;
