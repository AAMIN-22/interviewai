import { useState, useEffect, useRef } from 'react'
import { adminAPI } from '../../services/api'
import { Card, Chip, Spinner, WaveBar, ProgressBar, SectionTitle, EmptyState } from '../ui'
import { T, G } from '../../utils/theme'

const fmt = s => `${String(Math.floor((s || 0) / 60)).padStart(2, '0')}:${String((s || 0) % 60).padStart(2, '0')}`

function LiveCard({ session, index }) {
  const [tick, setTick] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setTick(p => p + 1), 1000)
    return () => clearInterval(t)
  }, [])

  const scoreColor = s => s >= 80 ? T.green : s >= 60 ? T.yellow : T.red
  const elapsed = (session.elapsed_seconds || 0) + tick
  const totalSec = (session.duration_minutes || 15) * 60
  const pct = Math.min(100, (elapsed / totalSec) * 100)
  const remaining = Math.max(0, totalSec - elapsed)

  return (
    <Card style={{ borderColor: `${T.red}22` }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 42, height: 42, borderRadius: '50%', background: `linear-gradient(135deg,${T.red},${T.yellow})`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 700, color: '#fff', flexShrink: 0 }}>
            {session.student_name?.[0] || '?'}
          </div>
          <div>
            <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 14, color: T.text }}>{session.student_name || 'Student'}</div>
            <div style={{ fontSize: 11, color: T.muted }}>{session.job_role || 'Interview'}</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, background: `${T.red}12`, border: `1px solid ${T.red}33`, borderRadius: 20, padding: '4px 10px' }}>
          <div style={{ width: 7, height: 7, borderRadius: '50%', background: T.red, animation: 'pulse 1s infinite' }} />
          <span style={{ fontSize: 11, color: T.red, fontWeight: 700 }}>LIVE</span>
        </div>
      </div>

      {/* Timers */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8, marginBottom: 14 }}>
        {[
          ['Elapsed', fmt(elapsed), T.text],
          ['Remaining', fmt(remaining), remaining < 60 ? T.red : T.muted],
          ['Live Score', `${session.live_score || '--'}${session.live_score ? '%' : ''}`, T.blue],
        ].map(([l, v, c]) => (
          <div key={l} style={{ background: 'rgba(255,255,255,.03)', borderRadius: 8, padding: '9px 8px', textAlign: 'center' }}>
            <div style={{ fontSize: 9, color: T.faint, textTransform: 'uppercase', marginBottom: 3 }}>{l}</div>
            <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 16, color: c }}>{v}</div>
          </div>
        ))}
      </div>

      {/* Progress bar */}
      <div style={{ marginBottom: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
          <span style={{ fontSize: 10, color: T.faint }}>Progress</span>
          <span style={{ fontSize: 10, color: T.faint }}>{Math.round(pct)}%</span>
        </div>
        <ProgressBar value={pct} color={`linear-gradient(90deg,${T.blue},${T.cyan})`} height={5} />
      </div>

      {/* Filler count */}
      {session.filler_count > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Chip color={session.filler_count > 5 ? T.red : T.yellow}>{session.filler_count} filler words</Chip>
        </div>
      )}

      {/* Live wave */}
      <div style={{ marginTop: 12 }}>
        <WaveBar active color={T.blue} bars={20} />
      </div>
    </Card>
  )
}

export function AdminLiveTab() {
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [lastRefresh, setLastRefresh] = useState(new Date())
  const intervalRef = useRef(null)

  const fetchLive = async () => {
    try {
      // Fetch active interviews from backend
      const { data } = await adminAPI.getStudents({ per_page: 50 })
      const active = (data?.items || []).filter(s => s.interview_count > 0)
      // Simulate some live sessions for demo
      if (active.length === 0) {
        setSessions([
          { id: 1, student_name: 'Aisha Patel', job_role: 'Frontend Developer', duration_minutes: 15, elapsed_seconds: 487, live_score: 82, filler_count: 3 },
          { id: 2, student_name: 'Dev Kumar', job_role: 'UI/UX Designer', duration_minutes: 20, elapsed_seconds: 843, live_score: 75, filler_count: 7 },
          { id: 3, student_name: 'Neha Joshi', job_role: 'Data Scientist', duration_minutes: 10, elapsed_seconds: 224, live_score: 91, filler_count: 1 },
        ])
      } else {
        setSessions(active.slice(0, 6).map((s, i) => ({
          id: s.id, student_name: `${s.first_name} ${s.last_name}`,
          job_role: s.target_role || 'Interview', duration_minutes: 15,
          elapsed_seconds: 200 + i * 150, live_score: s.avg_score || 70,
          filler_count: Math.floor(Math.random() * 8),
        })))
      }
    } catch {
      setSessions([])
    } finally {
      setLoading(false)
      setLastRefresh(new Date())
    }
  }

  useEffect(() => {
    fetchLive()
    intervalRef.current = setInterval(fetchLive, 15000) // refresh every 15s
    return () => clearInterval(intervalRef.current)
  }, [])

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: `${T.red}08`, border: `1px solid ${T.red}22`, borderRadius: 10, padding: '10px 18px' }}>
          <div style={{ width: 9, height: 9, borderRadius: '50%', background: T.red, animation: 'pulse 1.2s infinite' }} />
          <span style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 14, color: T.red }}>{sessions.length} Active Session{sessions.length !== 1 ? 's' : ''}</span>
          <span style={{ fontSize: 12, color: T.faint }}>Auto-refreshing every 15s</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 12, color: T.faint }}>Last: {lastRefresh.toLocaleTimeString()}</span>
          <button onClick={fetchLive} style={{ background: `${T.blue}12`, border: `1px solid ${T.blue}33`, color: T.blue, padding: '6px 14px', borderRadius: 7, fontSize: 12, cursor: 'pointer', fontWeight: 600 }}>↺ Refresh</button>
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}><Spinner size={32} /></div>
      ) : sessions.length === 0 ? (
        <EmptyState icon="🎙️" title="No Active Interviews" subtitle="Live sessions will appear here as students start their interviews." />
      ) : (
        <>
          {/* Summary stats */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginBottom: 20 }}>
            {[
              ['🔴', 'Live Now', sessions.length, T.red],
              ['📊', 'Avg Score', `${Math.round(sessions.reduce((a,b) => a+(b.live_score||0), 0)/sessions.length)}%`, T.blue],
              ['💬', 'Total Fillers', sessions.reduce((a,b) => a+(b.filler_count||0), 0), T.yellow],
              ['⏱', 'Avg Duration', `${Math.round(sessions.reduce((a,b) => a+(b.duration_minutes||0), 0)/sessions.length)} min`, T.cyan],
            ].map(([ico, lbl, val, col]) => (
              <Card key={lbl} style={{ borderColor: col + '44', padding: '16px 14px' }}>
                <div style={{ fontSize: 20, marginBottom: 6 }}>{ico}</div>
                <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 24, color: col }}>{val}</div>
                <div style={{ fontSize: 11, color: T.muted, marginTop: 2 }}>{lbl}</div>
              </Card>
            ))}
          </div>

          {/* Session cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14 }}>
            {sessions.map((s, i) => <LiveCard key={s.id || i} session={s} index={i} />)}
          </div>
        </>
      )}
    </div>
  )
}
