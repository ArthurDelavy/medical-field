import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export const PublicOnlyRoute = () => {
  const { authenticated } = useAuth();


  if (authenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
};