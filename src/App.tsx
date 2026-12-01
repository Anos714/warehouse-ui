import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { AdminUsersPage } from './pages/AdminUsersPage';
import { AuditorDashboardPage } from './pages/AuditorDashboardPage';
import { LoginPage } from './pages/LoginPage';
import { ShuttleStatusPage } from './pages/ShuttleStatusPage';
import { WarehouseMapPage } from './pages/WarehouseMapPage';
import type { Role } from './types';

const RequireAuth: React.FC<{ children: React.ReactNode; allowedRoles?: Role[] }> = ({
  children,
  allowedRoles,
}) => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500 dark:bg-slate-950 dark:text-slate-400">
        Loading session...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="min-h-screen bg-slate-50 transition-colors duration-200 dark:bg-slate-950">
      <Navbar />
      <main>{children}</main>
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/"
              element={
                <RequireAuth>
                  <WarehouseMapPage />
                </RequireAuth>
              }
            />
            <Route
              path="/shuttle"
              element={
                <RequireAuth>
                  <ShuttleStatusPage />
                </RequireAuth>
              }
            />
            <Route
              path="/auditor"
              element={
                <RequireAuth allowedRoles={['AUDITOR', 'ADMIN']}>
                  <AuditorDashboardPage />
                </RequireAuth>
              }
            />
            <Route
              path="/admin/users"
              element={
                <RequireAuth allowedRoles={['ADMIN']}>
                  <AdminUsersPage />
                </RequireAuth>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;
