import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { GLOBAL_CSS } from './utils/theme'

import { ProtectedRoute, PublicRoute } from './components/layout/ProtectedRoute'
import LandingPage    from './pages/LandingPage'
import NotFoundPage   from './pages/NotFoundPage'
import { LoginPage, RegisterPage } from './pages/AuthPages'
import { DashboardPage, ProfilePage, ResumePage, HistoryPage, SettingsPage } from './pages/StudentPages'
import { InterviewSetupPage, ReportPage } from './pages/InterviewPages'
import { LiveInterviewPageV2 } from './pages/LiveInterviewV2'
import { AdminDashboard, AdminStudents, AdminJobRoles, AdminSettings, AdminLive } from './pages/AdminPages'

export default function App() {
  return (
    <>
      <style>{GLOBAL_CSS}</style>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3500,
          style: {
            background: '#1A1A1A', color: '#F5F5F5',
            border: '1px solid #2A2A2A', fontSize: 13, borderRadius: 10,
          },
          success: { iconTheme: { primary: '#22C55E', secondary: '#1A1A1A' } },
          error:   { iconTheme: { primary: '#EF4444', secondary: '#1A1A1A' } },
        }}
      />
      <BrowserRouter>
        <Routes>
          {/* ── Public ── */}
          <Route path="/"         element={<LandingPage />} />
          <Route path="/login"    element={<PublicRoute><LoginPage /></PublicRoute>} />
          <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />

          {/* ── Student ── */}
          <Route path="/dashboard"     element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="/profile"       element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
          <Route path="/resume"        element={<ProtectedRoute><ResumePage /></ProtectedRoute>} />
          <Route path="/interview"     element={<ProtectedRoute><InterviewSetupPage /></ProtectedRoute>} />
          <Route path="/interview/:id" element={<ProtectedRoute><LiveInterviewPageV2 /></ProtectedRoute>} />
          <Route path="/report/:id"    element={<ProtectedRoute><ReportPage /></ProtectedRoute>} />
          <Route path="/history"       element={<ProtectedRoute><HistoryPage /></ProtectedRoute>} />
          <Route path="/settings"      element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />

          {/* ── Admin ── */}
          <Route path="/admin"          element={<ProtectedRoute adminOnly><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/students" element={<ProtectedRoute adminOnly><AdminStudents /></ProtectedRoute>} />
          <Route path="/admin/live"     element={<ProtectedRoute adminOnly><AdminLive /></ProtectedRoute>} />
          <Route path="/admin/roles"    element={<ProtectedRoute adminOnly><AdminJobRoles /></ProtectedRoute>} />
          <Route path="/admin/settings" element={<ProtectedRoute adminOnly><AdminSettings /></ProtectedRoute>} />

          {/* ── 404 ── */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </>
  )
}
