import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { Input, Btn, Spinner } from '../components/ui'
import { T, G, GLOBAL_CSS, JOB_ROLES, SKILLS_LIST } from '../utils/theme'

const bgStyle = {
  minHeight: '100vh', background: T.bg, display: 'flex', alignItems: 'center',
  justifyContent: 'center', fontFamily: "'DM Sans',sans-serif", position: 'relative', overflow: 'hidden',
}

// ─── LOGIN PAGE ───────────────────────────────────────────────────────────────
export function LoginPage() {
  const [role, setRole] = useState('student')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { login, loading, error, clearError } = useAuthStore()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    clearError()
    try {
      const data = await login(email, password)
      navigate(data.role === 'admin' ? '/admin' : '/dashboard')
    } catch {}
  }

  return (
    <div style={bgStyle}>
      <div style={{ position: 'fixed', top: '-20%', right: '-10%', width: 500, height: 500, background: `radial-gradient(circle,${T.blue}10 0%,transparent 70%)`, pointerEvents: 'none' }} />
      <div style={{ position: 'fixed', bottom: '-10%', left: '-10%', width: 400, height: 400, background: `radial-gradient(circle,${T.neon}08 0%,transparent 70%)`, pointerEvents: 'none' }} />
      <style>{GLOBAL_CSS}</style>

      <div style={{ background: T.card, border: `1px solid ${T.cardBorder}`, borderRadius: 20, padding: '44px 40px', width: '100%', maxWidth: 420, position: 'relative', zIndex: 1, animation: 'fadeUp .4s ease' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 28, fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 20 }}>
          ⚡ <span style={{ background: `linear-gradient(135deg,${T.blue},${T.cyan})`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>InterviewAI</span>
        </div>

        <h2 style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 26, color: T.text, marginBottom: 4, letterSpacing: '-.5px' }}>Welcome Back</h2>
        <p style={{ fontSize: 13, color: T.muted, marginBottom: 24 }}>Sign in to your account</p>

        {/* Role toggle */}
        <div style={{ display: 'flex', background: 'rgba(255,255,255,.04)', borderRadius: 10, padding: 4, marginBottom: 18, gap: 4 }}>
          {[['student', '🎓 Student'], ['admin', '🛡️ Admin']].map(([r, label]) => (
            <button key={r} onClick={() => setRole(r)} style={{
              flex: 1, padding: '9px 0', borderRadius: 7, border: `1px solid ${role === r ? T.blue + '44' : 'transparent'}`,
              background: role === r ? `${T.blue}18` : 'transparent', color: role === r ? T.blue : T.muted,
              fontSize: 13, fontWeight: 500, cursor: 'pointer',
            }}>{label}</button>
          ))}
        </div>

        <div style={{ background: `${T.blue}08`, border: `1px solid ${T.blue}22`, borderRadius: 8, padding: '7px 14px', fontSize: 12, color: T.blue, marginBottom: 18 }}>
          {role === 'admin' ? '📧 admin@interviewai.com  /  🔑 admin123' : '📧 student@gmail.com  /  🔑 student123 (demo)'}
        </div>

        <form onSubmit={handleSubmit}>
          <Input label="Email" type="email" placeholder="Enter your email" value={email} onChange={e => setEmail(e.target.value)} required />
          <Input label="Password" type="password" placeholder="Enter your password" value={password} onChange={e => setPassword(e.target.value)} required />
          {error && <div style={{ background: `${T.red}0f`, border: `1px solid ${T.red}33`, borderRadius: 8, padding: '8px 14px', fontSize: 13, color: T.red, marginBottom: 14 }}>{error}</div>}
          <Btn full disabled={loading} size="lg" style={{ marginTop: 4 }}>
            {loading ? <><Spinner size={14} color="#fff" /> Signing in…</> : `Sign In as ${role === 'admin' ? 'Admin' : 'Student'}`}
          </Btn>
        </form>
        <p style={{ textAlign: 'center', fontSize: 13, color: T.muted, marginTop: 20 }}>
          No account? <Link to="/register" style={{ color: T.blue, fontWeight: 600 }}>Sign up free →</Link>
        </p>
      </div>
    </div>
  )
}

// ─── REGISTER PAGE ────────────────────────────────────────────────────────────
export function RegisterPage() {
  const [step, setStep] = useState(0)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [form, setForm] = useState({
    firstName: '', lastName: '', email: '', password: '', confirmPassword: '', phone: '',
    college: '', degree: '', gradYear: '', targetRole: '', experience: '',
    linkedin: '', github: '', skills: [], bio: '',
  })
  const { register } = useAuthStore()
  const navigate = useNavigate()

  const set = k => e => setForm(p => ({ ...p, [k]: e.target.value }))
  const toggleSkill = sk => setForm(p => ({ ...p, skills: p.skills.includes(sk) ? p.skills.filter(s => s !== sk) : [...p.skills, sk] }))

  const STEPS = ['Account', 'Education', 'Career', 'Skills']

  const validate = () => {
    const e = {}
    if (step === 0) {
      if (!form.firstName.trim()) e.firstName = 'Required'
      if (!form.lastName.trim()) e.lastName = 'Required'
      if (!form.email.includes('@')) e.email = 'Valid email required'
      if (form.password.length < 8) e.password = 'Min 8 characters'
      if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match'
    }
    if (step === 1) {
      if (!form.college.trim()) e.college = 'Required'
    }
    if (step === 2) {
      if (!form.targetRole) e.targetRole = 'Required'
    }
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const next = async () => {
    if (!validate()) return
    if (step < 3) { setStep(p => p + 1); return }
    setLoading(true)
    try {
      await register({
        email: form.email, password: form.password,
        first_name: form.firstName, last_name: form.lastName, phone: form.phone,
      })
      // Update profile with extra info
      const { profileAPI } = await import('../services/api')
      await profileAPI.update({
        college: form.college, degree: form.degree, grad_year: form.gradYear,
        target_role: form.targetRole, experience: form.experience,
        skills: form.skills, bio: form.bio,
        linkedin_url: form.linkedin, github_url: form.github,
      })
      navigate('/dashboard')
    } catch (err) {
      setErrors({ submit: err.message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ ...bgStyle, alignItems: 'stretch', padding: 0 }}>
      <style>{GLOBAL_CSS}</style>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr', minHeight: '100vh', width: '100%' }}>
        {/* Left panel */}
        <div style={{ background: T.card, borderRight: `1px solid ${T.cardBorder}`, padding: '52px 48px', display: 'flex', flexDirection: 'column', gap: 28 }}>
          <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
            ⚡ <span style={{ background: `linear-gradient(135deg,${T.blue},${T.cyan})`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>InterviewAI</span>
          </div>
          <h2 style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 'clamp(24px,3vw,36px)', lineHeight: 1.15, letterSpacing: '-1px', color: T.text }}>
            Start Your Interview<br />Journey Today
          </h2>
          <p style={{ fontSize: 14, color: T.muted, lineHeight: 1.7 }}>
            Join 50,000+ students who practice smarter, build confidence, and walk into every interview ready to impress.
          </p>
          <div style={{ display: 'flex', gap: 20 }}>
            {[['50K+', 'Students'], ['94%', 'Confidence'], ['3x', 'More Offers']].map(([v, l]) => (
              <div key={l} style={{ textAlign: 'center' }}>
                <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 26, background: `linear-gradient(135deg,${T.blue},${T.cyan})`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>{v}</div>
                <div style={{ fontSize: 11, color: T.muted, marginTop: 2 }}>{l}</div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 'auto', background: `${T.blue}08`, border: `1px solid ${T.blue}22`, borderRadius: 14, padding: 20 }}>
            <p style={{ fontSize: 13, color: T.muted, lineHeight: 1.65, fontStyle: 'italic' }}>
              "InterviewAI helped me go from nervous wreck to confident candidate. Got my dream job in 3 weeks!"
            </p>
            <p style={{ fontSize: 12, color: T.blue, marginTop: 10, fontWeight: 600 }}>— Priya M., Software Engineer at Google</p>
          </div>
        </div>

        {/* Right form */}
        <div style={{ padding: '44px 52px', overflowY: 'auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
            <h3 style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 22, color: T.text }}>Create Account</h3>
            <span style={{ fontSize: 13, color: T.muted }}>Have an account? <Link to="/login" style={{ color: T.blue, fontWeight: 600 }}>Log in</Link></span>
          </div>

          {/* Step dots */}
          <div style={{ display: 'flex', alignItems: 'center', marginBottom: 32 }}>
            {STEPS.map((s, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', flex: i < STEPS.length - 1 ? 1 : 'none' }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5, minWidth: 70 }}>
                  <div style={{ width: 32, height: 32, borderRadius: '50%', background: i < step ? T.green : i === step ? G : 'transparent', border: i <= step ? 'none' : `2px solid ${T.faint}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: i <= step ? '#fff' : T.faint, boxShadow: i === step ? `0 0 14px ${T.blue}55` : 'none' }}>
                    {i < step ? '✓' : i + 1}
                  </div>
                  <span style={{ fontSize: 10, color: i === step ? T.blue : i < step ? T.green : T.faint, fontWeight: 600 }}>{s}</span>
                </div>
                {i < STEPS.length - 1 && <div style={{ flex: 1, height: 2, background: i < step ? T.blue : T.faint, margin: '0 4px', marginBottom: 20 }} />}
              </div>
            ))}
          </div>

          {/* Step 0 */}
          {step === 0 && (
            <div className="fade-up">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <Input label="First Name" placeholder="John" value={form.firstName} onChange={set('firstName')} required error={errors.firstName} />
                <Input label="Last Name" placeholder="Doe" value={form.lastName} onChange={set('lastName')} required error={errors.lastName} />
              </div>
              <Input label="Email" type="email" placeholder="john@example.com" value={form.email} onChange={set('email')} required error={errors.email} />
              <Input label="Password" type="password" placeholder="Min 8 characters" value={form.password} onChange={set('password')} required error={errors.password} />
              <Input label="Confirm Password" type="password" placeholder="Re-enter password" value={form.confirmPassword} onChange={set('confirmPassword')} required error={errors.confirmPassword} />
              <Input label="Phone (optional)" type="tel" placeholder="+91 98765 43210" value={form.phone} onChange={set('phone')} />
            </div>
          )}

          {/* Step 1 */}
          {step === 1 && (
            <div className="fade-up">
              <Input label="College / University" placeholder="e.g. IIT Delhi" value={form.college} onChange={set('college')} required error={errors.college} />
              <Input label="Degree / Course" placeholder="e.g. B.Tech Computer Science" value={form.degree} onChange={set('degree')} />
              <Select label="Graduation Year" value={form.gradYear} onChange={set('gradYear')} options={['2024','2025','2026','2027','2028']} />
              <div>
                <label style={{ display: 'block', fontSize: 12, color: T.muted, marginBottom: 5, fontWeight: 500 }}>Short Bio (optional)</label>
                <textarea placeholder="Tell us a little about yourself…" value={form.bio} onChange={set('bio')}
                  style={{ width: '100%', background: 'rgba(255,255,255,.04)', border: `1px solid ${T.cardBorder}`, borderRadius: 9, padding: '11px 14px', color: T.text, fontSize: 13, height: 90, resize: 'vertical' }} />
              </div>
            </div>
          )}

          {/* Step 2 */}
          {step === 2 && (
            <div className="fade-up">
              <Select label="Target Job Role" value={form.targetRole} onChange={set('targetRole')} options={JOB_ROLES} required />
              {errors.targetRole && <p style={{ fontSize: 11, color: T.red, marginTop: -12, marginBottom: 12 }}>{errors.targetRole}</p>}
              <Select label="Experience Level" value={form.experience} onChange={set('experience')} options={['Fresher (0 years)','0–1 year','1–2 years','2–4 years','4+ years']} />
              <Input label="LinkedIn URL" placeholder="https://linkedin.com/in/…" value={form.linkedin} onChange={set('linkedin')} />
              <Input label="GitHub URL" placeholder="https://github.com/…" value={form.github} onChange={set('github')} />
            </div>
          )}

          {/* Step 3 */}
          {step === 3 && (
            <div className="fade-up">
              <label style={{ display: 'block', fontSize: 12, color: T.muted, marginBottom: 10, fontWeight: 500 }}>Select Your Skills</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
                {SKILLS_LIST.map(sk => {
                  const on = form.skills.includes(sk)
                  return (
                    <button key={sk} onClick={() => toggleSkill(sk)} style={{
                      padding: '6px 14px', borderRadius: 8, border: `1px solid ${on ? T.blue : T.faint}`,
                      background: on ? `${T.blue}18` : 'rgba(255,255,255,.03)', color: on ? T.blue : T.muted,
                      fontSize: 12, fontWeight: 500, cursor: 'pointer',
                    }}>{on && '✓ '}{sk}</button>
                  )
                })}
              </div>
              {form.skills.length > 0 && <p style={{ fontSize: 12, color: T.green, marginBottom: 16 }}>✓ {form.skills.length} skill(s) selected</p>}
              {/* Summary */}
              <div style={{ background: `${T.blue}06`, border: `1px solid ${T.blue}18`, borderRadius: 12, padding: 18 }}>
                <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 14, color: T.text, marginBottom: 10 }}>📋 Account Summary</div>
                {[['Name', `${form.firstName} ${form.lastName}`], ['Email', form.email], ['College', form.college || '—'], ['Role', form.targetRole || '—']].map(([k, v]) => (
                  <div key={k} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 7 }}>
                    <span style={{ fontSize: 12, color: T.muted }}>{k}</span>
                    <span style={{ fontSize: 12, color: T.text, fontWeight: 500 }}>{v}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {errors.submit && <div style={{ background: `${T.red}0f`, border: `1px solid ${T.red}33`, borderRadius: 8, padding: '8px 14px', fontSize: 13, color: T.red, margin: '12px 0' }}>{errors.submit}</div>}

          <div style={{ display: 'flex', marginTop: 24, gap: 10 }}>
            {step > 0 && <Btn variant="ghost" onClick={() => setStep(p => p - 1)}>← Back</Btn>}
            <Btn disabled={loading} style={{ marginLeft: 'auto' }} onClick={next}>
              {loading ? <><Spinner size={13} color="#fff" /> Creating Account…</> : step === 3 ? '🚀 Create Account' : 'Next →'}
            </Btn>
          </div>
        </div>
      </div>
    </div>
  )
}

function Select({ label, value, onChange, options, required }) {
  return (
    <div style={{ marginBottom: 16 }}>
      {label && <label style={{ display: 'block', fontSize: 12, color: T.muted, marginBottom: 5, fontWeight: 500 }}>{label}{required && <span style={{ color: T.blue }}> *</span>}</label>}
      <select value={value} onChange={onChange} style={{ width: '100%', background: T.card, border: `1px solid ${T.cardBorder}`, borderRadius: 9, padding: '11px 14px', color: value ? T.text : T.muted, fontSize: 13, cursor: 'pointer' }}>
        <option value="">Select…</option>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  )
}
