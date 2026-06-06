import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { profileAPI, resumeAPI, interviewAPI } from '../services/api'
import { AppLayout, PageHeader } from '../components/layout/AppLayout'
import { Card, Btn, Input, Spinner, ProgressBar, ProgressRing, Chip, SectionTitle, EmptyState, scoreColor, WaveBar } from '../components/ui'
import { ResumeUploadWidget } from '../components/student/ResumeUploadWidget'
import { T, G, GLOBAL_CSS, JOB_ROLES, SKILLS_LIST } from '../utils/theme'
import { fmtDurationLong, fmtDate, fmtRelative, scoreLabel, getGrade } from '../utils/format'
import toast from 'react-hot-toast'

const fmt = s => `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`

// ─── DASHBOARD ────────────────────────────────────────────────────────────────
export function DashboardPage() {
  const { user } = useAuthStore()
  const navigate = useNavigate()
  const [history, setHistory] = useState([])
  const [resume, setResume] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      interviewAPI.history().catch(() => ({ data: [] })),
      resumeAPI.getLatest().catch(() => ({ data: null })),
    ]).then(([h, r]) => {
      setHistory(h.data || [])
      setResume(r.data)
    }).finally(() => setLoading(false))
  }, [])

  const completed = history.filter(h => h.status === 'completed')
  const avgScore = completed.length ? Math.round(completed.reduce((a, b) => a + (b.overall_score || 0), 0) / completed.length) : 0
  const bestScore = completed.length ? Math.max(...completed.map(h => h.overall_score || 0)) : 0
  const totalFillers = completed.reduce((a, b) => a + (b.filler_count || 0), 0)

  return (
    <AppLayout>
      <style>{GLOBAL_CSS}</style>
      <div style={{ padding: '28px 32px', maxWidth: 1100 }}>
        <PageHeader
          title={`Welcome back, ${user?.first_name}! 👋`}
          subtitle="Ready to practise your next interview?"
          action={<Btn onClick={() => navigate('/interview')}>🎙️ Start Interview</Btn>}
        />

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}><Spinner size={36} /></div>
        ) : (
          <div className="fade-in">
            {/* Stat Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, marginBottom: 14 }}>
              {[
                { icon: '🎯', label: 'Avg Score',       value: `${avgScore}%`,     color: T.blue },
                { icon: '🏆', label: 'Best Score',      value: `${Math.round(bestScore)}%`, color: T.green },
                { icon: '📋', label: 'Interviews Done', value: completed.length,   color: T.cyan },
                { icon: '💬', label: 'Total Fillers',   value: totalFillers,       color: T.yellow },
              ].map(c => (
                <Card key={c.label} style={{ borderColor: c.color + '44' }}>
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: c.color + '18', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, marginBottom: 10 }}>{c.icon}</div>
                  <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 28, color: c.color, letterSpacing: '-1px' }}>{c.value}</div>
                  <div style={{ fontSize: 12, color: T.muted, marginTop: 2 }}>{c.label}</div>
                </Card>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
              {/* Recent interviews */}
              <Card>
                <SectionTitle>🕐 Recent Interviews</SectionTitle>
                {completed.length === 0 ? (
                  <EmptyState icon="🎙️" title="No interviews yet" subtitle="Start your first interview to see results here." />
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {completed.slice(0, 4).map(iv => (
                      <div key={iv.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', background: 'rgba(255,255,255,.02)', borderRadius: 10, border: `1px solid ${T.cardBorder}` }}>
                        <div style={{ fontSize: 20 }}>🎙️</div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 13, color: T.text }}>{iv.job_role}</div>
                          <div style={{ fontSize: 11, color: T.muted, marginTop: 2 }}>{iv.duration_minutes} min · {iv.filler_count} fillers</div>
                        </div>
                        <span style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 15, color: scoreColor(iv.overall_score) }}>{iv.overall_score ? `${Math.round(iv.overall_score)}%` : '—'}</span>
                        <Btn size="sm" variant="blue" onClick={() => navigate(`/report/${iv.id}`)}>View</Btn>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              {/* Quick info */}
              <Card>
                <SectionTitle>⚡ Quick Overview</SectionTitle>
                {[
                  { icon: '📄', label: 'Resume', val: resume ? `✅ ATS: ${resume.ats_score}%` : '❌ Not uploaded', color: resume ? T.green : T.red },
                  { icon: '🎯', label: 'Target Role', val: user?.profile?.target_role || 'Not set' },
                  { icon: '🏫', label: 'College', val: user?.profile?.college || 'Not set' },
                  { icon: '💼', label: 'Experience', val: user?.profile?.experience || 'Not set' },
                  { icon: '📅', label: 'Grad Year', val: user?.profile?.grad_year || 'Not set' },
                ].map(r => (
                  <div key={r.label} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: `1px solid rgba(255,255,255,.04)` }}>
                    <span style={{ fontSize: 15, width: 22 }}>{r.icon}</span>
                    <span style={{ fontSize: 12, color: T.muted, width: 90 }}>{r.label}</span>
                    <span style={{ fontSize: 12, color: r.color || T.text, fontWeight: 500, flex: 1 }}>{r.val}</span>
                  </div>
                ))}
                {!resume && <Btn size="sm" onClick={() => navigate('/resume')} style={{ marginTop: 12 }}>📄 Upload Resume</Btn>}
              </Card>
            </div>

            {/* Score progress */}
            {completed.length > 0 && (
              <Card>
                <SectionTitle>📈 Score Progress</SectionTitle>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {completed.slice(0, 5).map((iv, i) => (
                    <div key={iv.id}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                        <span style={{ fontSize: 12, color: T.muted }}>{iv.job_role} · {iv.duration_minutes} min</span>
                        <span style={{ fontSize: 13, fontWeight: 700, color: scoreColor(iv.overall_score) }}>{iv.overall_score ? `${Math.round(iv.overall_score)}%` : '—'}</span>
                      </div>
                      <ProgressBar value={iv.overall_score || 0} color={scoreColor(iv.overall_score || 0)} />
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </div>
        )}
      </div>
    </AppLayout>
  )
}

// ─── PROFILE PAGE ─────────────────────────────────────────────────────────────
export function ProfilePage() {
  const { user } = useAuthStore()
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    firstName: user?.first_name || '', lastName: user?.last_name || '',
    email: user?.email || '', phone: user?.phone || '',
    college: user?.profile?.college || '', degree: user?.profile?.degree || '',
    gradYear: user?.profile?.grad_year || '', targetRole: user?.profile?.target_role || '',
    experience: user?.profile?.experience || '', bio: user?.profile?.bio || '',
    linkedin: user?.profile?.linkedin_url || '', github: user?.profile?.github_url || '',
    skills: user?.profile?.skills || [],
  })

  const set = k => e => setForm(p => ({ ...p, [k]: e.target.value }))
  const toggleSkill = sk => setForm(p => ({ ...p, skills: p.skills.includes(sk) ? p.skills.filter(s => s !== sk) : [...p.skills, sk] }))

  const save = async () => {
    setSaving(true)
    try {
      await profileAPI.update({
        first_name: form.firstName, last_name: form.lastName, phone: form.phone,
        college: form.college, degree: form.degree, grad_year: form.gradYear,
        target_role: form.targetRole, experience: form.experience,
        skills: form.skills, bio: form.bio,
        linkedin_url: form.linkedin, github_url: form.github,
      })
      toast.success('Profile saved!')
    } catch { toast.error('Failed to save') } finally { setSaving(false) }
  }

  return (
    <AppLayout>
      <style>{GLOBAL_CSS}</style>
      <div style={{ padding: '28px 32px', maxWidth: 1000 }}>
        <PageHeader title="My Profile" subtitle="Manage your personal and career information" />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
          {/* Avatar */}
          <Card>
            <SectionTitle>👤 Profile</SectionTitle>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, padding: '10px 0 20px' }}>
              <div style={{ width: 80, height: 80, borderRadius: '50%', background: G, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, fontWeight: 700, color: '#fff', animation: 'glow 3s ease-in-out infinite' }}>
                {form.firstName[0]}{form.lastName[0]}
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 18, color: T.text }}>{form.firstName} {form.lastName}</div>
                <div style={{ fontSize: 13, color: T.muted, marginTop: 2 }}>{form.targetRole}</div>
              </div>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, color: T.muted, marginBottom: 5 }}>Bio</label>
              <textarea value={form.bio} onChange={set('bio')} placeholder="Write a short bio…" style={{ width: '100%', background: 'rgba(255,255,255,.04)', border: `1px solid ${T.cardBorder}`, borderRadius: 9, padding: '11px 14px', color: T.text, fontSize: 13, height: 100, resize: 'vertical' }} />
            </div>
          </Card>

          {/* Personal info */}
          <Card>
            <SectionTitle>📋 Personal Info</SectionTitle>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <Input label="First Name" value={form.firstName} onChange={set('firstName')} />
              <Input label="Last Name"  value={form.lastName}  onChange={set('lastName')} />
            </div>
            <Input label="Email"    type="email" value={form.email}    onChange={set('email')} />
            <Input label="Phone"    type="tel"   value={form.phone}    onChange={set('phone')} />
            <Input label="LinkedIn" value={form.linkedin}  onChange={set('linkedin')} placeholder="https://linkedin.com/in/…" />
            <Input label="GitHub"   value={form.github}    onChange={set('github')}   placeholder="https://github.com/…" />
          </Card>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
          <Card>
            <SectionTitle>🎓 Education</SectionTitle>
            <Input label="College / University" value={form.college} onChange={set('college')} />
            <Input label="Degree / Course" value={form.degree} onChange={set('degree')} />
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 12, color: T.muted, marginBottom: 5 }}>Graduation Year</label>
              <select value={form.gradYear} onChange={set('gradYear')} style={{ width: '100%', background: T.card, border: `1px solid ${T.cardBorder}`, borderRadius: 9, padding: '11px 14px', color: T.text, fontSize: 13 }}>
                <option value="">Select…</option>
                {['2024','2025','2026','2027','2028'].map(y => <option key={y}>{y}</option>)}
              </select>
            </div>
          </Card>
          <Card>
            <SectionTitle>💼 Career Goals</SectionTitle>
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 12, color: T.muted, marginBottom: 5 }}>Target Role</label>
              <select value={form.targetRole} onChange={set('targetRole')} style={{ width: '100%', background: T.card, border: `1px solid ${T.cardBorder}`, borderRadius: 9, padding: '11px 14px', color: T.text, fontSize: 13 }}>
                <option value="">Select…</option>
                {JOB_ROLES.map(r => <option key={r}>{r}</option>)}
              </select>
            </div>
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 12, color: T.muted, marginBottom: 5 }}>Experience Level</label>
              <select value={form.experience} onChange={set('experience')} style={{ width: '100%', background: T.card, border: `1px solid ${T.cardBorder}`, borderRadius: 9, padding: '11px 14px', color: T.text, fontSize: 13 }}>
                <option value="">Select…</option>
                {['Fresher (0 years)','0–1 year','1–2 years','2–4 years','4+ years'].map(e => <option key={e}>{e}</option>)}
              </select>
            </div>
          </Card>
        </div>

        <Card>
          <SectionTitle>🛠️ Skills</SectionTitle>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {SKILLS_LIST.map(sk => {
              const on = form.skills.includes(sk)
              return (
                <button key={sk} onClick={() => toggleSkill(sk)} style={{ padding: '6px 14px', borderRadius: 8, border: `1px solid ${on ? T.blue : T.faint}`, background: on ? `${T.blue}18` : 'rgba(255,255,255,.03)', color: on ? T.blue : T.muted, fontSize: 12, cursor: 'pointer' }}>
                  {on && '✓ '}{sk}
                </button>
              )
            })}
          </div>
        </Card>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
          <Btn variant="ghost">Discard</Btn>
          <Btn disabled={saving} onClick={save}>{saving ? <><Spinner size={13} color="#fff" /> Saving…</> : '💾 Save Profile'}</Btn>
        </div>
      </div>
    </AppLayout>
  )
}

// ─── RESUME PAGE ──────────────────────────────────────────────────────────────
export function ResumePage() {
  const [resume, setResume] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    resumeAPI.getLatest()
      .then(r => setResume(r.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  return (
    <AppLayout>
      <style>{GLOBAL_CSS}</style>
      <div style={{ padding: '28px 32px', maxWidth: 1100 }}>
        <PageHeader title="Resume & ATS" subtitle="Upload your PDF resume for an AI-powered ATS score and improvement tips" />
        {loading
          ? <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}><Spinner size={36} /></div>
          : <ResumeUploadWidget existingResume={resume} onUploaded={setResume} />
        }
      </div>
    </AppLayout>
  )
}

// ─── HISTORY PAGE ─────────────────────────────────────────────────────────────
export function HistoryPage() {
  const navigate = useNavigate()
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    interviewAPI.history().then(r => setHistory(r.data || [])).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const completed = history.filter(h => h.status === 'completed')

  return (
    <AppLayout>
      <style>{GLOBAL_CSS}</style>
      <div style={{ padding: '28px 32px', maxWidth: 900 }}>
        <PageHeader title="Interview History" subtitle={`${completed.length} completed interviews`} />
        {loading ? <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}><Spinner size={36} /></div>
          : completed.length === 0 ? <EmptyState icon="🎙️" title="No interviews yet" subtitle="Start your first interview to see history here." />
          : (
            <div className="fade-in">
              <Card style={{ marginBottom: 14 }}>
                <SectionTitle>📋 All Completed Interviews</SectionTitle>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {completed.map(iv => (
                    <div key={iv.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 16px', background: 'rgba(255,255,255,.02)', borderRadius: 11, border: `1px solid ${T.cardBorder}` }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                        <div style={{ width: 42, height: 42, borderRadius: 10, background: `${T.blue}12`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>🎙️</div>
                        <div>
                          <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 14, color: T.text }}>{iv.job_role}</div>
                          <div style={{ fontSize: 12, color: T.muted, marginTop: 2 }}>{iv.duration_minutes} min · {iv.filler_count} fillers · {fmt(iv.elapsed_seconds || 0)}</div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                        <div style={{ textAlign: 'center' }}>
                          <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 18, color: scoreColor(iv.overall_score || 0) }}>{iv.overall_score ? `${Math.round(iv.overall_score)}%` : '—'}</div>
                          <div style={{ fontSize: 10, color: T.faint }}>Score</div>
                        </div>
                        <Chip color={T.green}>Completed</Chip>
                        <Btn size="sm" variant="blue" onClick={() => navigate(`/report/${iv.id}`)}>View Report</Btn>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              {/* Bar chart */}
              <Card>
                <SectionTitle>📈 Score Trend</SectionTitle>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, height: 120, padding: '8px 0' }}>
                  {completed.slice(0, 8).map((iv, i) => (
                    <div key={iv.id} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontSize: 11, fontFamily: "'Syne',sans-serif", fontWeight: 700, color: scoreColor(iv.overall_score || 0) }}>{iv.overall_score ? `${Math.round(iv.overall_score)}%` : '—'}</span>
                      <div style={{ width: '100%', height: `${(iv.overall_score || 0) * 0.9}px`, maxHeight: 100, background: `linear-gradient(${scoreColor(iv.overall_score || 0)},${scoreColor(iv.overall_score || 0)}88)`, borderRadius: '5px 5px 0 0' }} />
                      <span style={{ fontSize: 9, color: T.faint }}>#{i + 1}</span>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          )
        }
      </div>
    </AppLayout>
  )
}

// ─── SETTINGS PAGE ────────────────────────────────────────────────────────────
export function SettingsPage() {
  const [pw, setPw] = useState({ current: '', newPw: '', confirm: '' })
  const [intLen, setIntLen] = useState('15min')

  return (
    <AppLayout>
      <style>{GLOBAL_CSS}</style>
      <div style={{ padding: '28px 32px', maxWidth: 800 }}>
        <PageHeader title="Settings" subtitle="Account preferences and configuration" />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
          <Card>
            <SectionTitle>⏱️ Default Interview Length</SectionTitle>
            <p style={{ fontSize: 13, color: T.muted, marginBottom: 16, lineHeight: 1.5 }}>Set the default duration for your interviews.</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 8 }}>
              {['5min','10min','15min','20min'].map(l => (
                <button key={l} onClick={() => { setIntLen(l); toast.success(`Default set to ${l}`) }} style={{ padding: '16px 8px', borderRadius: 11, border: `1px solid ${intLen === l ? T.blue : T.cardBorder}`, background: intLen === l ? `${T.blue}18` : 'rgba(255,255,255,.02)', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                  <span style={{ fontSize: 20 }}>⏱</span>
                  <span style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 14, color: intLen === l ? T.blue : T.text }}>{l}</span>
                </button>
              ))}
            </div>
          </Card>
          <Card>
            <SectionTitle>🔐 Change Password</SectionTitle>
            <Input label="Current Password" type="password" placeholder="••••••••" value={pw.current} onChange={e => setPw(p => ({ ...p, current: e.target.value }))} />
            <Input label="New Password" type="password" placeholder="••••••••" value={pw.newPw} onChange={e => setPw(p => ({ ...p, newPw: e.target.value }))} />
            <Input label="Confirm New" type="password" placeholder="••••••••" value={pw.confirm} onChange={e => setPw(p => ({ ...p, confirm: e.target.value }))} />
            <Btn onClick={() => toast.success('Password updated!')}>Update Password</Btn>
          </Card>
        </div>
        <Card>
          <SectionTitle>⚠️ Danger Zone</SectionTitle>
          <div style={{ display: 'flex', gap: 12 }}>
            <Btn variant="warn" onClick={() => toast('Data export sent to your email.')}>Export My Data</Btn>
            <Btn variant="danger" onClick={() => toast.error('Contact support to delete your account.')}>Delete Account</Btn>
          </div>
        </Card>
      </div>
    </AppLayout>
  )
}
