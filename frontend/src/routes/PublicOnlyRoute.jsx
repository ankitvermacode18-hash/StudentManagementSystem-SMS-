import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import FullPageLoader from '../components/ui/FullPageLoader.jsx';

const PublicOnlyRoute = () => {
  const { user, loading } = useAuth();

  if (loading) return <FullPageLoader />;

  if (user) {
    return (
      <Navigate to={user.role === 'teacher' ? '/teacher/dashboard' : '/student/dashboard'} replace />
    );
  }

  return <Outlet />;
};

export default PublicOnlyRoute;
