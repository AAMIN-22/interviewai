import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'

/**
 * useAuth — convenience hook wrapping the Zustand auth store.
 * Provides typed access to auth state + common auth actions.
 */
export function useAuth() {
  const navigate = useNavigate()
  const store = useAuthStore()

  const logout = useCallback(() => {
    store.logout()
    navigate('/login')
  }, [store, navigate])

  const requireAuth = useCallback(() => {
    if (!store.isAuthenticated()) {
      navigate('/login')
      return false
    }
    return true
  }, [store, navigate])

  const redirectIfAuthed = useCallback(() => {
    if (store.isAuthenticated()) {
      navigate(store.isAdmin() ? '/admin' : '/dashboard')
      return true
    }
    return false
  }, [store, navigate])

  return {
    // State
    user:            store.user,
    token:           store.token,
    loading:         store.loading,
    error:           store.error,
    isAuthenticated: store.isAuthenticated(),
    isAdmin:         store.isAdmin(),
    isStudent:       store.isStudent(),
    // Auth details
    userId:       store.user?.user_id || store.user?.id,
    firstName:    store.user?.first_name,
    lastName:     store.user?.last_name,
    email:        store.user?.email,
    fullName:     store.user ? `${store.user.first_name} ${store.user.last_name}` : '',
    role:         store.user?.role,
    initials:     store.user
      ? `${store.user.first_name?.[0] || ''}${store.user.last_name?.[0] || ''}`.toUpperCase()
      : '??',
    // Actions
    login:          store.login,
    register:       store.register,
    logout,
    clearError:     store.clearError,
    requireAuth,
    redirectIfAuthed,
  }
}
