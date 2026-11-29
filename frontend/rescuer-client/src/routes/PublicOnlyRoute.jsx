import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const PublicOnlyRoute = () => {
  const { authenticated } = useAuth();


  if (authenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
};