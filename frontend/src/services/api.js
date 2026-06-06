import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

const api = axios.create({
  baseURL: `${API_URL}/api`,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
})

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Handle 401 globally — redirect to login
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

// ─── Auth ─────────────────────────────────────────────────
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data)    => api.post('/auth/login', data),
  me: ()           => api.get('/auth/me'),
}

// ─── Profile ──────────────────────────────────────────────
export const profileAPI = {
  update: (data) => api.put('/profile', data),
}

// ─── Resume ───────────────────────────────────────────────
export const resumeAPI = {
  upload: (file) => {
    const fd = new FormData()
    fd.append('file', file)
    return api.post('/resume/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
  },
  getLatest: () => api.get('/resume/latest'),
  getAll:    () => api.get('/resume/all'),
}

// ─── Interview ────────────────────────────────────────────
export const interviewAPI = {
  create:      (data)          => api.post('/interview/create', data),
  submitAnswer:(data)          => api.post('/interview/answer', data),
  end:         (id, data)      => api.post(`/interview/end/${id}`, data),
  history:     ()              => api.get('/interview/history'),
  getReport:   (interviewId)   => api.get(`/report/${interviewId}`),
  jobRoles:    ()              => api.get('/job-roles'),
}

// ─── Admin ────────────────────────────────────────────────
export const adminAPI = {
  getStudents: (params) => api.get('/admin/students', { params }),
  getStats:    ()       => api.get('/admin/stats'),
  blockStudent:(id)     => api.put(`/admin/student/${id}/block`),
  deleteStudent:(id)    => api.delete(`/admin/student/${id}`),
  getStudentInterviews:(id) => api.get(`/admin/student/${id}/interviews`),
  getJobRoles: ()       => api.get('/admin/job-roles'),
  createJobRole:(data)  => api.post('/admin/job-roles', data),
  toggleJobRole:(id)    => api.put(`/admin/job-roles/${id}/toggle`),
}

export default api
