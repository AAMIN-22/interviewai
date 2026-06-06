import { create } from 'zustand'
import { authAPI } from '../services/api'

const getStoredUser = () => {
  try { return JSON.parse(localStorage.getItem('user') || 'null') } catch { return null }
}

export const useAuthStore = create((set, get) => ({
  user: getStoredUser(),
  token: localStorage.getItem('token') || null,
  loading: false,
  error: null,

  login: async (email, password) => {
    set({ loading: true, error: null })
    try {
      const { data } = await authAPI.login({ email, password })
      localStorage.setItem('token', data.access_token)
      localStorage.setItem('user', JSON.stringify(data))
      set({ user: data, token: data.access_token, loading: false })
      return data
    } catch (err) {
      const msg = err.response?.data?.detail || 'Login failed'
      set({ error: msg, loading: false })
      throw new Error(msg)
    }
  },

  register: async (formData) => {
    set({ loading: true, error: null })
    try {
      const { data } = await authAPI.register(formData)
      localStorage.setItem('token', data.access_token)
      localStorage.setItem('user', JSON.stringify(data))
      set({ user: data, token: data.access_token, loading: false })
      return data
    } catch (err) {
      const msg = err.response?.data?.detail || 'Registration failed'
      set({ error: msg, loading: false })
      throw new Error(msg)
    }
  },

  logout: () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    set({ user: null, token: null, error: null })
  },

  clearError: () => set({ error: null }),
  isAdmin: () => get().user?.role === 'admin',
  isStudent: () => get().user?.role === 'student',
  isAuthenticated: () => !!get().token,
}))
