import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastViewport } from './components/CommonUI';
import DashboardLayout from './layouts/DashboardLayout';
import HomePage from './pages/HomePage';
import { LoginPage, SignupPage } from './pages/AuthPages';
import DashboardOverviewPage from './pages/DashboardOverviewPage';
import MyEventsPage from './pages/MyEventsPage';
import CreateEventWizardPage from './pages/CreateEventWizardPage';
import EventManagementPage from './pages/EventManagementPage';
import OrgParticipantsPage from './pages/OrgParticipantsPage';
import { OrgProfilePage, OrgSettingsPage } from './pages/OrgProfileSettingsPages';
import PublicEventPage from './pages/PublicEventPage';
import { AdminDashboardPage, AdminLoginPage } from './pages/AdminPages';

function RequireOrg({ children }: { children: React.ReactNode }) {
  const { orgToken, organization } = useAuth();
  if (!orgToken || !organization) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { adminToken, admin } = useAuth();
  if (!adminToken || !admin) {
    return <Navigate to="/admin/login" replace />;
  }
  return <>{children}</>;
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
        <Routes>
          {/* Public Platform & Event Websites */}
          <Route path="/" element={<HomePage />} />
          <Route path="/event/:slug" element={<PublicEventPage />} />

          {/* Organization Authentication */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />

          {/* Protected Organization Workspace */}
          <Route
            path="/dashboard"
            element={
              <RequireOrg>
                <DashboardLayout />
              </RequireOrg>
            }
          >
            <Route index element={<DashboardOverviewPage />} />
            <Route path="events" element={<MyEventsPage />} />
            <Route path="events/new" element={<CreateEventWizardPage />} />
            <Route path="events/:id" element={<EventManagementPage />} />
            <Route path="participants" element={<OrgParticipantsPage />} />
            <Route path="profile" element={<OrgProfilePage />} />
            <Route path="settings" element={<OrgSettingsPage />} />
          </Route>

          {/* Platform Administrator Portal (RBAC Isolated) */}
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route
            path="/admin"
            element={
              <RequireAdmin>
                <AdminDashboardPage />
              </RequireAdmin>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
          <ToastViewport />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
