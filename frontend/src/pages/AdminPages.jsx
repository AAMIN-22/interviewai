import { useState, useEffect } from 'react'
import { adminAPI } from '../services/api'
import { AppLayout, PageHeader } from '../components/layout/AppLayout'
import { Card, Btn, Chip, Spinner, ProgressBar, SectionTitle, EmptyState, scoreColor } from '../components/ui'
import { AdminLiveTab } from '../components/admin/LiveInterviewsTab'
import { T, G, GLOBAL_CSS } from '../utils/theme'
import toast from 'react-hot-toast'

// ─── ADMIN DASHBOARD ──────────────────────────────────────────────────────────
export function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([adminAPI.getStats(), adminAPI.getStudents({ per_page: 8 })]).then(([s, st]) => {
      setStats(s.data); setStudents(st.data?.items || [])
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const best = students.length ? [...students].sort((a, b) => (b.avg_score || 0) - (a.avg_score || 0))[0] : null

  return (
    <AppLayout>
      <style>{GLOBAL_CSS}</style>
      <div style={{ padding: '28px 32px', maxWidth: 1100 }}>
        <PageHeader title="Admin Dashboard" subtitle="Platform overview and key metrics" />
        {loading ? <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}><Spinner size={36} /></div> : (
          <div className="fade-in">
            {/* Stat cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, marginBottom: 16 }}>
              {[
                { icon: '🎓', label: 'Total Students', value: stats?.total_students || 0, color: T.blue },
                { icon: '🔴', label: 'Live Interviews', value: stats?.active_interviews || 0, color: T.red, pulse: true },
                { icon: '📄', label: 'Resumes Uploaded', value: stats?.total_resumes || 0, color: T.cyan },
                { icon: '⭐', label: 'Avg Score', value: `${stats?.avg_score || 0}%`, color: T.yellow },
              ].map(c => (
                <Card key={c.label} style={{ borderColor: c.color + '44' }}>
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: c.color + '18', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, marginBottom: 10 }}>{c.icon}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {c.pulse && <div style={{ width: 7, height: 7, borderRadius: '50%', background: c.color, animation: 'pulse 1.5s infinite' }} />}
                    <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 30, color: c.color, letterSpacing: '-1px' }}>{c.value}</div>
                  </div>
                  <div style={{ fontSize: 12, color: T.muted, marginTop: 2 }}>{c.label}</div>
                </Card>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              {/* Best performer */}
              <Card>
                <SectionTitle>🏆 Top Students</SectionTitle>
                {students.slice(0, 5).map((s, i) => (
                  <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 0', borderBottom: `1px solid rgba(255,255,255,.04)` }}>
                    <span style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 12, color: T.faint, width: 22 }}>#{i + 1}</span>
                    <div style={{ width: 30, height: 30, borderRadius: '50%', background: G, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: '#fff', flexShrink: 0 }}>
                      {s.first_name?.[0]}{s.last_name?.[0]}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, fontFamily: "'Syne',sans-serif", fontWeight: 700, color: T.text }}>{s.first_name} {s.last_name}</div>
                      <div style={{ fontSize: 11, color: T.muted }}>{s.target_role || 'No role'}</div>
                    </div>
                    <div style={{ width: 80 }}><ProgressBar value={s.avg_score || 0} color={scoreColor(s.avg_score || 0)} height={5} /></div>
                    <span style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 13, color: scoreColor(s.avg_score || 0), width: 36, textAlign: 'right' }}>{s.avg_score ? `${s.avg_score}%` : '—'}</span>
                  </div>
                ))}
              </Card>

              {/* Recent students */}
              <Card>
                <SectionTitle>🆕 Recent Registrations</SectionTitle>
                {students.slice(0, 5).map(s => (
                  <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 0', borderBottom: `1px solid rgba(255,255,255,.04)` }}>
                    <div style={{ width: 32, height: 32, borderRadius: '50%', background: G, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: '#fff', flexShrink: 0 }}>
                      {s.first_name?.[0]}{s.last_name?.[0]}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 12, fontWeight: 600, color: T.text }}>{s.first_name} {s.last_name}</div>
                      <div style={{ fontSize: 11, color: T.muted }}>{s.email}</div>
                    </div>
                    <Chip color={s.is_blocked ? T.red : T.green}>{s.is_blocked ? 'Blocked' : 'Active'}</Chip>
                    <span style={{ fontSize: 11, color: T.faint }}>{s.interview_count} iv</span>
                  </div>
                ))}
              </Card>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  )
}

// ─── ADMIN STUDENTS ───────────────────────────────────────────────────────────
export function AdminStudents() {
  const [students, setStudents] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState(null)
  const [actionLoading, setActionLoading] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const { data } = await adminAPI.getStudents({ page, per_page: 15, search: search || undefined })
      setStudents(data.items || []); setTotal(data.total || 0)
    } catch {} finally { setLoading(false) }
  }

  useEffect(() => { load() }, [page, search])

  const block = async (id) => {
    setActionLoading(true)
    try { await adminAPI.blockStudent(id); toast.success('Status updated'); load() } catch { toast.error('Failed') } finally { setActionLoading(false) }
  }
  const del = async (id) => {
    if (!window.confirm('Delete this student permanently?')) return
    setActionLoading(true)
    try { await adminAPI.deleteStudent(id); toast.success('Student deleted'); setSelected(null); load() } catch { toast.error('Failed') } finally { setActionLoading(false) }
  }

  return (
    <AppLayout>
      <style>{GLOBAL_CSS}</style>
      <div style={{ padding: '28px 32px', maxWidth: 1100 }}>
        <PageHeader title="Students" subtitle={`${total} total students registered`} />

        {/* Search */}
        <div style={{ display: 'flex', gap: 10, marginBottom: 18 }}>
          <input value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} placeholder="🔍  Search name or email…"
            style={{ flex: 1, background: T.card, border: `1px solid ${T.cardBorder}`, borderRadius: 9, padding: '10px 14px', color: T.text, fontSize: 13 }} />
        </div>

        {/* Table */}
        <Card style={{ padding: 0, overflow: 'hidden' }}>
          {loading ? <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><Spinner size={28} /></div> : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  {['Student', 'Email', 'Role', 'Interviews', 'Avg Score', 'Status', 'Actions'].map(h => (
                    <th key={h} style={{ padding: '13px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: T.faint, borderBottom: `1px solid ${T.cardBorder}`, textTransform: 'uppercase', letterSpacing: '.5px', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
                </thead>
              <tbody>
                {students.map(s => (
                  <tr key={s.id} style={{ borderBottom: `1px solid rgba(255,255,255,.03)` }}>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                        <div style={{ width: 30, height: 30, borderRadius: '50%', background: G, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: '#fff', flexShrink: 0 }}>{s.first_name?.[0]}{s.last_name?.[0]}</div>
                        <div>
                          <div style={{ fontSize: 12, fontWeight: 600, color: T.text }}>{s.first_name} {s.last_name}</div>
                          <div style={{ fontSize: 10, color: T.faint }}>{new Date(s.created_at).toLocaleDateString()}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: 12, color: T.muted }}>{s.email}</td>
                    <td style={{ padding: '12px 16px' }}><span style={{ background: `${T.blue}12`, color: T.blue, padding: '2px 9px', borderRadius: 5, fontSize: 11, whiteSpace: 'nowrap' }}>{s.target_role || '—'}</span></td>
                    <td style={{ padding: '12px 16px' }}><span style={{ background: 'rgba(255,255,255,.06)', padding: '2px 9px', borderRadius: 5, fontSize: 11 }}>{s.interview_count}</span></td>
                    <td style={{ padding: '12px 16px' }}><span style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 13, color: scoreColor(s.avg_score || 0) }}>{s.avg_score ? `${s.avg_score}%` : '—'}</span></td>
                    <td style={{ padding: '12px 16px' }}><Chip color={s.is_blocked ? T.red : T.green}>{s.is_blocked ? '✕ Blocked' : '● Active'}</Chip></td>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'flex', gap: 5 }}>
                        <Btn size="sm" variant="blue" onClick={() => setSelected(s)}>View</Btn>
                        <Btn size="sm" variant={s.is_blocked ? 'success' : 'warn'} disabled={actionLoading} onClick={() => block(s.id)}>{s.is_blocked ? 'Unblock' : 'Block'}</Btn>
                        <Btn size="sm" variant="danger" disabled={actionLoading} onClick={() => del(s.id)}>Delete</Btn>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>

        {/* Pagination */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 16 }}>
          {page > 1 && <Btn size="sm" variant="ghost" onClick={() => setPage(p => p - 1)}>← Prev</Btn>}
          <span style={{ fontSize: 12, color: T.muted, padding: '6px 12px' }}>Page {page} of {Math.ceil(total / 15) || 1}</span>
          {page * 15 < total && <Btn size="sm" variant="ghost" onClick={() => setPage(p => p + 1)}>Next →</Btn>}
        </div>

        {/* Student detail modal */}
        {selected && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.75)', backdropFilter: 'blur(4px)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            onClick={() => setSelected(null)}>
            <div style={{ background: '#141414', border: `1px solid ${T.cardBorder}`, borderRadius: 18, padding: 30, width: '100%', maxWidth: 500, animation: 'fadeIn .3s ease', position: 'relative' }}
              onClick={e => e.stopPropagation()}>
              <button onClick={() => setSelected(null)} style={{ position: 'absolute', top: 14, right: 14, background: 'rgba(255,255,255,.05)', border: 'none', color: T.muted, width: 28, height: 28, borderRadius: '50%', cursor: 'pointer' }}>✕</button>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 22 }}>
                <div style={{ width: 54, height: 54, borderRadius: '50%', background: G, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, fontWeight: 700, color: '#fff' }}>{selected.first_name?.[0]}{selected.last_name?.[0]}</div>
                <div>
                  <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 18, color: T.text }}>{selected.first_name} {selected.last_name}</div>
                  <div style={{ fontSize: 13, color: T.muted }}>{selected.email}</div>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10, marginBottom: 20, background: 'rgba(255,255,255,.02)', borderRadius: 10, padding: 14 }}>
                {[['Interviews', selected.interview_count, T.blue], ['Avg Score', selected.avg_score ? `${selected.avg_score}%` : '—', T.green], ['Status', selected.is_blocked ? 'Blocked' : 'Active', selected.is_blocked ? T.red : T.green]].map(([l, v, c]) => (
                  <div key={l} style={{ textAlign: 'center' }}>
                    <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 20, color: c }}>{v}</div>
                    <div style={{ fontSize: 10, color: T.muted, marginTop: 2 }}>{l}</div>
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <Btn variant={selected.is_blocked ? 'success' : 'warn'} disabled={actionLoading} onClick={() => { block(selected.id); setSelected({ ...selected, is_blocked: !selected.is_blocked }) }}>
                  {selected.is_blocked ? 'Unblock' : 'Block'} Student
                </Btn>
                <Btn variant="danger" disabled={actionLoading} onClick={() => del(selected.id)}>Delete</Btn>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  )
}

// ─── ADMIN LIVE ───────────────────────────────────────────────────────────────
export function AdminLive() {
  return (
    <AppLayout>
      <style>{GLOBAL_CSS}</style>
      <div style={{ padding: '28px 32px', maxWidth: 1100 }}>
        <PageHeader title="Live Interviews" subtitle="Monitor all active interview sessions in real time" />
        <AdminLiveTab />
      </div>
    </AppLayout>
  )
}
export function AdminJobRoles() {
  const [roles, setRoles] = useState([])
  const [newRole, setNewRole] = useState('')
  const [loading, setLoading] = useState(true)
  const [adding, setAdding] = useState(false)

  const load = () => adminAPI.getJobRoles().then(r => setRoles(r.data || [])).catch(() => {}).finally(() => setLoading(false))
  useEffect(() => { load() }, [])

  const add = async () => {
    if (!newRole.trim()) return
    setAdding(true)
    try { await adminAPI.createJobRole({ name: newRole }); setNewRole(''); toast.success(`"${newRole}" added!`); load() }
    catch (err) { toast.error(err.response?.data?.detail || 'Failed') } finally { setAdding(false) }
  }
  const toggle = async (id, name, active) => {
    try { await adminAPI.toggleJobRole(id); toast.success(`"${name}" ${active ? 'deactivated' : 'activated'}`); load() }
    catch { toast.error('Failed') }
  }

  return (
    <AppLayout>
      <style>{GLOBAL_CSS}</style>
      <div style={{ padding: '28px 32px', maxWidth: 900 }}>
        <PageHeader title="Job Roles" subtitle={`${roles.length} roles configured`} />
        <div style={{ display: 'flex', gap: 10, marginBottom: 22 }}>
          <input value={newRole} onChange={e => setNewRole(e.target.value)} placeholder="Enter new job role name…" onKeyDown={e => e.key === 'Enter' && add()}
            style={{ flex: 1, background: T.card, border: `1px solid ${T.cardBorder}`, borderRadius: 9, padding: '10px 14px', color: T.text, fontSize: 13, maxWidth: 360 }} />
          <Btn disabled={adding} onClick={add}>{adding ? <Spinner size={13} color="#fff" /> : '+ Add Role'}</Btn>
        </div>
        {loading ? <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><Spinner size={28} /></div> : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14 }}>
            {roles.map(r => (
              <Card key={r.id}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <span style={{ fontSize: 22 }}>💼</span>
                  <Chip color={r.is_active ? T.green : T.red}>{r.is_active ? 'Active' : 'Inactive'}</Chip>
                </div>
                <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 15, color: T.text, marginBottom: 8 }}>{r.name}</div>
                <div style={{ fontSize: 12, color: T.muted, marginBottom: 14 }}>📝 {r.question_count} questions</div>
                <Btn size="sm" variant={r.is_active ? 'warn' : 'success'} onClick={() => toggle(r.id, r.name, r.is_active)}>
                  {r.is_active ? 'Deactivate' : 'Activate'}
                </Btn>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  )
}

// ─── ADMIN SETTINGS ───────────────────────────────────────────────────────────
export function AdminSettings() {
  const [intLen, setIntLen] = useState('15min')
  return (
    <AppLayout>
      <style>{GLOBAL_CSS}</style>
      <div style={{ padding: '28px 32px', maxWidth: 800 }}>
        <PageHeader title="Admin Settings" subtitle="Platform configuration" />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <Card>
            <SectionTitle>⏱️ Default Interview Length</SectionTitle>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 8 }}>
              {['5min','10min','15min','20min'].map(l => (
                <button key={l} onClick={() => { setIntLen(l); toast.success(`Default set to ${l}`) }} style={{ padding: '16px 6px', borderRadius: 11, border: `1px solid ${intLen === l ? T.blue : T.cardBorder}`, background: intLen === l ? `${T.blue}18` : 'rgba(255,255,255,.02)', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                  <span style={{ fontSize: 18 }}>⏱</span>
                  <span style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 14, color: intLen === l ? T.blue : T.text }}>{l}</span>
                </button>
              ))}
            </div>
          </Card>
          <Card>
            <SectionTitle>🛡️ Admin Account</SectionTitle>
            {[['Admin Email', 'admin@interviewai.com'], ['Role', 'Super Admin'], ['Last Login', 'Today']].map(([l, v]) => (
              <div key={l} style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 10, color: T.muted, textTransform: 'uppercase', letterSpacing: '.5px', marginBottom: 4 }}>{l}</div>
                <div style={{ fontSize: 13, color: T.text }}>{v}</div>
              </div>
            ))}
            <Btn size="sm" onClick={() => toast.success('Password reset email sent!')}>Change Password</Btn>
          </Card>
        </div>
      </div>
    </AppLayout>
  )
}
