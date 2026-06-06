import { Navigate } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'

export function ProtectedRoute({ children, adminOnly = false }) {
  const { isAuthenticated, isAdmin } = useAuthStore()
  if (!isAuthenticated()) return <Navigate to="/login" replace />
  if (adminOnly && !isAdmin()) return <Navigate to="/dashboard" replace />
  return children
}

export function PublicRoute({ children }) {
  const { isAuthenticated, isAdmin } = useAuthStore()
  if (isAuthenticated()) return <Navigate to={isAdmin() ? '/admin' : '/dashboard'} replace />
  return children
}
