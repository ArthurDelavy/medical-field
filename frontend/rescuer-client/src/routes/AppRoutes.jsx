import { Routes, Route, Navigate } from 'react-router-dom';
import { Login } from '../pages/Login';
import { Dashboard } from '../pages/Dashboard';
import { ProtectedRoute } from './ProtectedRoute';
import { PublicOnlyRoute } from './PublicOnlyRoute';
import { Medicines } from '../pages/Medicines';
import { People } from '../pages/People';
import { NewMedicalCare } from '../pages/NewMedicalCare';
import { MedicalCareDetails } from '../pages/MedicalCareDetails';
import { AdminDashboard } from '../pages/AdminDashboard';

export const AppRoutes = () => {
  return (
    <Routes>
      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<Login />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<Dashboard />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="/medicamentos" element={<Medicines />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="/pessoas" element={<People />} />
      </Route>

      <Route>
        <Route path="/atendimento/novo" element={<NewMedicalCare />} />
      </Route>

      <Route>
        <Route path="/atendimento/:id" element={<MedicalCareDetails />} />
      </Route>

      <Route>
        <Route path="/admin" element={<AdminDashboard />} />
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};