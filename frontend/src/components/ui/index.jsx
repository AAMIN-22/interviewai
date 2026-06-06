import { T, G } from '../../utils/theme'

// ─── Button ───────────────────────────────────────────────────────────────────
export function Btn({ children, onClick, variant = 'primary', size = 'md', disabled = false, full = false, style = {} }) {
  const sizes = { sm: '7px 14px', md: '10px 22px', lg: '14px 32px' }
  const fontSizes = { sm: 12, md: 13, lg: 15 }
  const base = {
    padding: sizes[size], fontSize: fontSizes[size], fontWeight: 700,
    borderRadius: 9, cursor: disabled ? 'not-allowed' : 'pointer',
    opacity: disabled ? 0.6 : 1, transition: 'all .2s', border: 'none',
    display: 'inline-flex', alignItems: 'center', gap: 6,
    width: full ? '100%' : undefined, justifyContent: full ? 'center' : undefined,
    ...style,
  }
  const variants = {
    primary: { background: G, color: '#fff', boxShadow: `0 4px 16px ${T.blue}33` },
    ghost:   { background: 'transparent', color: T.muted, border: `1px solid ${T.cardBorder}` },
    danger:  { background: `${T.red}12`, color: T.red, border: `1px solid ${T.red}33` },
    warn:    { background: `${T.yellow}12`, color: T.yellow, border: `1px solid ${T.yellow}33` },
    success: { background: `${T.green}12`, color: T.green, border: `1px solid ${T.green}33` },
    blue:    { background: `${T.blue}12`, color: T.blue, border: `1px solid ${T.blue}33` },
  }
  return <button style={{ ...base, ...variants[variant] }} onClick={onClick} disabled={disabled}>{children}</button>
}

// ─── Input ────────────────────────────────────────────────────────────────────
export function Input({ label, type = 'text', placeholder, value, onChange, required, hint, error, style = {} }) {
  return (
    <div style={{ marginBottom: 16 }}>
      {label && <label style={{ display: 'block', fontSize: 12, color: T.muted, marginBottom: 5, fontWeight: 500 }}>
        {label}{required && <span style={{ color: T.blue }}> *</span>}
      </label>}
      <input
        type={type} placeholder={placeholder} value={value}
        onChange={onChange} required={required}
        style={{
          width: '100%', background: 'rgba(255,255,255,.04)', border: `1px solid ${error ? T.red : T.cardBorder}`,
          borderRadius: 9, padding: '11px 14px', color: T.text, fontSize: 13,
          transition: 'border-color .2s, box-shadow .2s', ...style,
        }}
      />
      {error && <p style={{ fontSize: 11, color: T.red, marginTop: 4 }}>{error}</p>}
      {hint && !error && <p style={{ fontSize: 11, color: T.faint, marginTop: 4 }}>{hint}</p>}
    </div>
  )
}

// ─── Select ───────────────────────────────────────────────────────────────────
export function Select({ label, value, onChange, options = [], required, placeholder = 'Select…' }) {
  return (
    <div style={{ marginBottom: 16 }}>
      {label && <label style={{ display: 'block', fontSize: 12, color: T.muted, marginBottom: 5, fontWeight: 500 }}>
        {label}{required && <span style={{ color: T.blue }}> *</span>}
      </label>}
      <select value={value} onChange={onChange} style={{
        width: '100%', background: T.card, border: `1px solid ${T.cardBorder}`,
        borderRadius: 9, padding: '11px 14px', color: value ? T.text : T.muted, fontSize: 13, cursor: 'pointer',
      }}>
        <option value="">{placeholder}</option>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  )
}

// ─── Card ─────────────────────────────────────────────────────────────────────
export function Card({ children, style = {}, glow = false }) {
  return (
    <div style={{
      background: T.card, border: `1px solid ${glow ? T.blue + '44' : T.cardBorder}`,
      borderRadius: 14, padding: 22,
      boxShadow: glow ? `0 0 30px ${T.blue}18` : undefined,
      ...style,
    }}>
      {children}
    </div>
  )
}

// ─── Badge / Chip ─────────────────────────────────────────────────────────────
export function Chip({ children, color = T.blue }) {
  return (
    <span style={{
      background: color + '18', border: `1px solid ${color}33`, color,
      padding: '3px 10px', borderRadius: 6, fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap',
    }}>
      {children}
    </span>
  )
}

// ─── Spinner ──────────────────────────────────────────────────────────────────
export function Spinner({ size = 18, color = T.blue }) {
  return (
    <div style={{
      width: size, height: size, border: `2px solid ${color}22`,
      borderTopColor: color, borderRadius: '50%', animation: 'spin .7s linear infinite', flexShrink: 0,
    }} />
  )
}

// ─── Progress Bar ─────────────────────────────────────────────────────────────
export function ProgressBar({ value, color = T.blue, height = 6 }) {
  return (
    <div style={{ height, background: 'rgba(255,255,255,.06)', borderRadius: 4, overflow: 'hidden' }}>
      <div style={{ height: '100%', width: `${Math.min(100, Math.max(0, value))}%`, background: color, borderRadius: 4, transition: 'width .5s ease' }} />
    </div>
  )
}

// ─── Progress Ring ────────────────────────────────────────────────────────────
export function ProgressRing({ value, size = 80, stroke = 7, color = T.blue, label }) {
  const r = (size - stroke * 2) / 2
  const c = 2 * Math.PI * r
  const safe = Math.min(100, Math.max(0, value))
  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={T.faint} strokeWidth={stroke} />
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={stroke}
          strokeDasharray={`${safe/100*c} ${c}`} strokeLinecap="round"
          style={{ transition: 'stroke-dasharray .8s ease' }} />
      </svg>
      <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', textAlign: 'center' }}>
        <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: size > 70 ? 18 : 13, color, lineHeight: 1 }}>{safe}</div>
        {label && <div style={{ fontSize: 9, color: T.muted, marginTop: 1 }}>{label}</div>}
      </div>
    </div>
  )
}

// ─── Wave Bars ────────────────────────────────────────────────────────────────
export function WaveBar({ active = false, color = T.blue, bars = 16 }) {
  return (
    <div style={{ display: 'flex', gap: 3, alignItems: 'center', height: 32 }}>
      {Array(bars).fill(0).map((_, i) => (
        <div key={i} style={{
          width: 3, background: color, borderRadius: 2,
          height: active ? (Math.sin(i * 0.6) + 1) * 12 + 4 : 4,
          animation: active ? `wave ${0.6 + (i % 5) * 0.15}s ease-in-out infinite` : 'none',
          animationDelay: `${i * 0.06}s`,
          opacity: active ? 1 : 0.25,
          transition: 'height .3s, opacity .3s',
        }} />
      ))}
    </div>
  )
}

// ─── Toast notifications (simple) ─────────────────────────────────────────────
export function Toast({ message, type = 'success', onClose }) {
  const colors = { success: T.blue, error: T.red, warn: T.yellow }
  const icons  = { success: '✅', error: '❌', warn: '⚠️' }
  return (
    <div style={{
      position: 'fixed', top: 18, right: 18, zIndex: 9999,
      background: colors[type] + '15', border: `1px solid ${colors[type]}44`,
      color: colors[type], padding: '11px 18px', borderRadius: 11,
      fontSize: 13, fontWeight: 500, backdropFilter: 'blur(10px)',
      animation: 'fadeIn .3s ease', display: 'flex', alignItems: 'center', gap: 8,
      maxWidth: 340,
    }}>
      {icons[type]} {message}
      <span style={{ marginLeft: 8, cursor: 'pointer', opacity: .6 }} onClick={onClose}>✕</span>
    </div>
  )
}

// ─── Section title ────────────────────────────────────────────────────────────
export function SectionTitle({ children }) {
  return (
    <div style={{
      fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 14,
      color: T.text, marginBottom: 14,
    }}>
      {children}
    </div>
  )
}

// ─── Empty state ──────────────────────────────────────────────────────────────
export function EmptyState({ icon = '📭', title, subtitle }) {
  return (
    <div style={{ textAlign: 'center', padding: '40px 20px' }}>
      <div style={{ fontSize: 44, marginBottom: 12 }}>{icon}</div>
      <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 16, color: T.text, marginBottom: 6 }}>{title}</div>
      {subtitle && <div style={{ fontSize: 13, color: T.muted, lineHeight: 1.6, maxWidth: 280, margin: '0 auto' }}>{subtitle}</div>}
    </div>
  )
}

// ─── Score color helper ───────────────────────────────────────────────────────
export function scoreColor(score) {
  if (score >= 85) return T.green
  if (score >= 65) return T.yellow
  return T.red
}
