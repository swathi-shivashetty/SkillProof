import React from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { PageLoader } from './components/UI';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import StudentOverview from './pages/StudentOverview';
import StudentProfilePage from './pages/StudentProfilePage';
import StudentSkillsPage from './pages/StudentSkillsPage';
import StudentProjectsPage from './pages/StudentProjectsPage';
import StudentCertificatesPage from './pages/StudentCertificatesPage';
import StudentAchievementsPage from './pages/StudentAchievementsPage';
import CodingAssessmentsPage from './pages/CodingAssessmentsPage';
import SettingsPage from './pages/SettingsPage';
import PublicPortfolioPage from './pages/PublicPortfolioPage';
import AdminDashboardPage from './pages/AdminDashboardPage';

function AccessDenied({ role }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 dark:bg-slate-950">
      <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-lg dark:border-rose-900/60 dark:bg-slate-900">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-600 dark:bg-rose-950 dark:text-rose-400">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h1 className="mt-4 text-2xl font-extrabold text-slate-900 dark:text-white">403 — Access Restricted</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          You do not have permission to view this page. Administrator consoles are strictly protected and accessible only to authorized <strong>ADMIN</strong> accounts.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            to={role === 'ADMIN' ? '/admin' : '/dashboard'}
            className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Go to My Dashboard
          </Link>
          <Link
            to="/"
            className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ProtectedRoute({ allowedRole, children }) {
  const { user, authChecking } = useAuth();
  if (authChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <PageLoader label="Verifying session..." />
      </div>
    );
  }
  if (!user) {
    return <Navigate to={allowedRole === 'ADMIN' ? '/admin/login' : '/login'} replace />;
  }
  if (allowedRole && user.role !== allowedRole) {
    if (allowedRole === 'ADMIN') {
      return <AccessDenied role={user.role} />;
    }
    return <Navigate to="/admin" replace />;
  }
  return children;
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage defaultMode="STUDENT" />} />
              <Route path="/admin/login" element={<LoginPage defaultMode="ADMIN" />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/student/:username" element={<PublicPortfolioPage />} />

              {/* Student Dashboard Routes */}
              <Route path="/dashboard" element={<ProtectedRoute allowedRole="STUDENT"><StudentOverview /></ProtectedRoute>} />
              <Route path="/dashboard/profile" element={<ProtectedRoute allowedRole="STUDENT"><StudentProfilePage /></ProtectedRoute>} />
              <Route path="/dashboard/skills" element={<ProtectedRoute allowedRole="STUDENT"><StudentSkillsPage /></ProtectedRoute>} />
              <Route path="/dashboard/verification" element={<ProtectedRoute allowedRole="STUDENT"><StudentSkillsPage verificationView /></ProtectedRoute>} />
              <Route path="/dashboard/projects" element={<ProtectedRoute allowedRole="STUDENT"><StudentProjectsPage /></ProtectedRoute>} />
              <Route path="/dashboard/certificates" element={<ProtectedRoute allowedRole="STUDENT"><StudentCertificatesPage /></ProtectedRoute>} />
              <Route path="/dashboard/achievements" element={<ProtectedRoute allowedRole="STUDENT"><StudentAchievementsPage /></ProtectedRoute>} />
              <Route path="/dashboard/assessments" element={<ProtectedRoute allowedRole="STUDENT"><CodingAssessmentsPage /></ProtectedRoute>} />
              <Route path="/dashboard/settings" element={<ProtectedRoute allowedRole="STUDENT"><SettingsPage /></ProtectedRoute>} />

              {/* Admin Dashboard Routes (Strictly ROLE_ADMIN only) */}
              <Route path="/admin" element={<ProtectedRoute allowedRole="ADMIN"><AdminDashboardPage section="overview" /></ProtectedRoute>} />
              <Route path="/admin/performance" element={<ProtectedRoute allowedRole="ADMIN"><AdminDashboardPage section="performance" /></ProtectedRoute>} />
              <Route path="/admin/students" element={<ProtectedRoute allowedRole="ADMIN"><AdminDashboardPage section="students" /></ProtectedRoute>} />
              <Route path="/admin/skills" element={<ProtectedRoute allowedRole="ADMIN"><AdminDashboardPage section="skills" /></ProtectedRoute>} />
              <Route path="/admin/certificates" element={<ProtectedRoute allowedRole="ADMIN"><AdminDashboardPage section="certificates" /></ProtectedRoute>} />
              <Route path="/admin/projects" element={<ProtectedRoute allowedRole="ADMIN"><AdminDashboardPage section="projects" /></ProtectedRoute>} />
              <Route path="/admin/questions" element={<ProtectedRoute allowedRole="ADMIN"><AdminDashboardPage section="questions" /></ProtectedRoute>} />
              <Route path="/admin/admins" element={<ProtectedRoute allowedRole="ADMIN"><AdminDashboardPage section="admins" /></ProtectedRoute>} />
              <Route path="/admin/reports" element={<ProtectedRoute allowedRole="ADMIN"><AdminDashboardPage section="reports" /></ProtectedRoute>} />
              <Route path="/admin/settings" element={<ProtectedRoute allowedRole="ADMIN"><SettingsPage /></ProtectedRoute>} />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
