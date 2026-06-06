/**
 * Shared formatting utilities for the frontend.
 */

/** Format seconds as MM:SS */
export const fmtDuration = (seconds) => {
  const s = Math.max(0, Math.floor(seconds || 0))
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

/** Format seconds as human-readable: "2 min 34 sec" */
export const fmtDurationLong = (seconds) => {
  const s = Math.max(0, Math.floor(seconds || 0))
  const m = Math.floor(s / 60)
  const sec = s % 60
  if (m === 0) return `${sec} sec`
  if (sec === 0) return `${m} min`
  return `${m} min ${sec} sec`
}

/** Format a Date or ISO string as "Jan 12, 2025" */
export const fmtDate = (dateVal) => {
  if (!dateVal) return '—'
  try {
    return new Date(dateVal).toLocaleDateString('en-IN', {
      year: 'numeric', month: 'short', day: 'numeric',
    })
  } catch { return String(dateVal) }
}

/** Format a Date as "Jan 12, 2025 · 3:45 PM" */
export const fmtDateTime = (dateVal) => {
  if (!dateVal) return '—'
  try {
    return new Date(dateVal).toLocaleString('en-IN', {
      year: 'numeric', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit',
    })
  } catch { return String(dateVal) }
}

/** Format relative time: "2 hours ago", "just now", "3 days ago" */
export const fmtRelative = (dateVal) => {
  if (!dateVal) return '—'
  const diff = Date.now() - new Date(dateVal).getTime()
  const sec  = Math.floor(diff / 1000)
  const min  = Math.floor(sec / 60)
  const hr   = Math.floor(min / 60)
  const day  = Math.floor(hr / 24)
  if (sec < 60)    return 'just now'
  if (min < 60)    return `${min} min ago`
  if (hr < 24)     return `${hr} hour${hr > 1 ? 's' : ''} ago`
  if (day < 7)     return `${day} day${day > 1 ? 's' : ''} ago`
  return fmtDate(dateVal)
}

/** Format score with color tier: returns { label, color } */
export const scoreLabel = (score) => {
  if (score == null) return { label: '—', color: '#444444' }
  if (score >= 90)   return { label: 'Excellent', color: '#22C55E' }
  if (score >= 80)   return { label: 'Good',      color: '#22C55E' }
  if (score >= 70)   return { label: 'Average',   color: '#FACC15' }
  if (score >= 60)   return { label: 'Below Avg', color: '#FACC15' }
  return               { label: 'Needs Work',  color: '#EF4444' }
}

/** Get letter grade from score */
export const getGrade = (score) => {
  if (score >= 90) return 'A'
  if (score >= 80) return 'B'
  if (score >= 70) return 'C'
  if (score >= 60) return 'D'
  return 'F'
}

/** Format file size: 1024 → "1.0 KB" */
export const fmtFileSize = (bytes) => {
  if (!bytes) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  let i = 0
  let size = bytes
  while (size >= 1024 && i < units.length - 1) { size /= 1024; i++ }
  return `${size.toFixed(1)} ${units[i]}`
}

/** Truncate text with ellipsis */
export const truncate = (str, maxLen = 60) => {
  if (!str) return ''
  return str.length <= maxLen ? str : str.substring(0, maxLen - 3) + '…'
}

/** Capitalize first letter of each word */
export const titleCase = (str) =>
  str ? str.replace(/\b\w/g, c => c.toUpperCase()) : ''

/** Get initials from full name: "Aisha Patel" → "AP" */
export const getInitials = (firstName = '', lastName = '') =>
  `${firstName[0] || ''}${lastName[0] || ''}`.toUpperCase()
