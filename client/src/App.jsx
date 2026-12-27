import { useMemo } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { createQueryClient } from './api/queryClient.js';
import { AppLayout } from './layouts/AppLayout.jsx';
import { ProtectedRoute } from './routes/ProtectedRoute.jsx';
import { GuestRoute } from './routes/GuestRoute.jsx';
import { RoleRoute } from './routes/RoleRoute.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { HistoryPage } from './pages/HistoryPage.jsx';
import { ReportsPage } from './pages/ReportsPage.jsx';
import { DoctorDashboardPage } from './pages/DoctorDashboardPage.jsx';
import { DoctorPatientReportPage } from './pages/DoctorPatientReportPage.jsx';

function App() {
  const queryClient = useMemo(() => createQueryClient(), []);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route element={<GuestRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />

              <Route element={<RoleRoute allowedRole="PATIENT" />}>
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/history" element={<HistoryPage />} />
                <Route path="/reports" element={<ReportsPage />} />
              </Route>

              <Route element={<RoleRoute allowedRole="DOCTOR" />}>
                <Route path="/doctor" element={<DoctorDashboardPage />} />
                <Route path="/doctor/patients/:patientId" element={<DoctorPatientReportPage />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
