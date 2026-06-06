/**
 * Shared validation utilities for frontend forms.
 */

export const validators = {
  required: (v) => (!v || !String(v).trim() ? 'This field is required' : null),

  email: (v) => {
    if (!v) return 'Email is required'
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return re.test(v) ? null : 'Enter a valid email address'
  },

  password: (v) => {
    if (!v) return 'Password is required'
    if (v.length < 8) return 'Password must be at least 8 characters'
    return null
  },

  confirmPassword: (pass, confirm) => {
    if (!confirm) return 'Please confirm your password'
    return pass === confirm ? null : 'Passwords do not match'
  },

  name: (v) => {
    if (!v || !String(v).trim()) return 'Name is required'
    if (String(v).trim().length < 2) return 'Name must be at least 2 characters'
    if (String(v).trim().length > 50) return 'Name must be under 50 characters'
    return null
  },

  phone: (v) => {
    if (!v) return null // optional
    const re = /^\+?[\d\s\-().]{8,20}$/
    return re.test(v) ? null : 'Enter a valid phone number'
  },

  url: (v) => {
    if (!v) return null // optional
    try { new URL(v); return null } catch { return 'Enter a valid URL (include https://)' }
  },

  minLength: (min) => (v) =>
    v && v.length < min ? `Must be at least ${min} characters` : null,

  maxLength: (max) => (v) =>
    v && v.length > max ? `Must be under ${max} characters` : null,

  year: (v) => {
    if (!v) return null
    const y = parseInt(v)
    const curr = new Date().getFullYear()
    return (y >= 2020 && y <= curr + 6) ? null : 'Enter a valid graduation year'
  },
}

/**
 * Run multiple validators on a single value.
 * Returns the first error found, or null.
 */
export function validate(value, ...fns) {
  for (const fn of fns) {
    const err = fn(value)
    if (err) return err
  }
  return null
}

/**
 * Validate an entire form object.
 * schema: { fieldName: [validator, ...] }
 * Returns { fieldName: errorString } — empty object means no errors.
 */
export function validateForm(values, schema) {
  const errors = {}
  for (const [field, rules] of Object.entries(schema)) {
    const err = validate(values[field], ...rules)
    if (err) errors[field] = err
  }
  return errors
}

/** Check if a validateForm result has any errors */
export const hasErrors = (errors) => Object.keys(errors).length > 0
