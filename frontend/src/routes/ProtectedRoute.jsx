import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export const ProtectedRoute = () => {
  const { authenticated } = useAuth();


  if (!authenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
};