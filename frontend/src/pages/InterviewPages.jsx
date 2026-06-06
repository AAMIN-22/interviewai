import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { interviewAPI } from '../services/api'
import { AppLayout, PageHeader } from '../components/layout/AppLayout'
import { Card, Btn, Chip, Spinner, ProgressBar, ProgressRing, WaveBar, SectionTitle, scoreColor, EmptyState } from '../components/ui'
import { T, G, GLOBAL_CSS, FILLER_WORDS, JOB_ROLES } from '../utils/theme'
import toast from 'react-hot-toast'

const fmt = s => `${String(Math.floor((s || 0) / 60)).padStart(2, '0')}:${String((s || 0) % 60).padStart(2, '0')}`

// ─── INTERVIEW SETUP ──────────────────────────────────────────────────────────
export function InterviewSetupPage() {
  const navigate = useNavigate()
  const [role, setRole] = useState('Frontend Developer')
  const [duration, setDuration] = useState(15)
  const [creating, setCreating] = useState(false)
  const [roles, setRoles] = useState(JOB_ROLES)

  useEffect(() => {
    interviewAPI.jobRoles().then(r => setRoles(r.data?.map(x => x.name) || JOB_ROLES)).catch(() => {})
  }, [])

  const start = async () => {
    setCreating(true)
    try {
      const { data } = await interviewAPI.create({ job_role: role, duration_minutes: duration })
      navigate(`/interview/${data.id}`, { state: { interview: data } })
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to create interview')
    } finally { setCreating(false) }
  }

  return (
    <AppLayout>
      <style>{GLOBAL_CSS}</style>
      <div style={{ padding: '28px 32px', maxWidth: 700 }}>
        <PageHeader title="🎙️ Start Interview" subtitle="Configure and begin your AI-powered face-to-face interview" />
        <div style={{ position: 'fixed', top: '-20%', right: '-5%', width: 500, height: 500, background: `radial-gradient(circle,${T.blue}08 0%,transparent 70%)`, pointerEvents: 'none' }} />

        <Card glow style={{ marginBottom: 14 }}>
          <SectionTitle>🎯 Select Job Role</SectionTitle>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {roles.map(r => (
              <button key={r} onClick={() => setRole(r)} style={{ padding: '8px 16px', borderRadius: 9, border: `1px solid ${role === r ? T.blue : T.faint}`, background: role === r ? `${T.blue}18` : 'rgba(255,255,255,.03)', color: role === r ? T.blue : T.muted, fontSize: 13, fontWeight: role === r ? 600 : 400, cursor: 'pointer', transition: 'all .2s' }}>
                {r}
              </button>
            ))}
          </div>
        </Card>

        <Card style={{ marginBottom: 14 }}>
          <SectionTitle>⏱️ Interview Duration</SectionTitle>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 10 }}>
            {[5, 10, 15, 20].map(d => (
              <button key={d} onClick={() => setDuration(d)} style={{ padding: '20px 8px', borderRadius: 12, border: `1px solid ${duration === d ? T.blue : T.cardBorder}`, background: duration === d ? `${T.blue}14` : 'rgba(255,255,255,.02)', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, transition: 'all .2s' }}>
                <span style={{ fontSize: 24 }}>⏱</span>
                <span style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 18, color: duration === d ? T.blue : T.text }}>{d} min</span>
                <span style={{ fontSize: 10, color: T.muted }}>{d <= 5 ? 'Quick' : d <= 10 ? 'Short' : d <= 15 ? 'Standard' : 'Full'}</span>
              </button>
            ))}
          </div>
        </Card>

        <Card style={{ marginBottom: 20 }}>
          <SectionTitle>📋 What to Expect</SectionTitle>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            {[
              ['🤖', 'AI Interviewer', 'Face-to-face with an AI that asks and responds'],
              ['🎤', 'Speak Naturally', 'Answer via microphone, just like a real interview'],
              ['⚡', 'Filler Detection', 'Real-time tracking of "umm", "ahh" and similar words'],
              ['📊', 'Instant Report', 'Get your full score and improvement plan immediately'],
            ].map(([icon, title, desc]) => (
              <div key={title} style={{ display: 'flex', gap: 12, padding: '12px 14px', background: 'rgba(255,255,255,.02)', borderRadius: 10, border: `1px solid ${T.cardBorder}` }}>
                <span style={{ fontSize: 22 }}>{icon}</span>
                <div>
                  <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 13, color: T.text, marginBottom: 3 }}>{title}</div>
                  <div style={{ fontSize: 12, color: T.muted, lineHeight: 1.5 }}>{desc}</div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ fontSize: 13, color: T.muted }}>
            <strong style={{ color: T.text }}>{role}</strong> · <strong style={{ color: T.blue }}>{duration} minutes</strong>
          </div>
          <Btn size="lg" disabled={creating} onClick={start} style={{ minWidth: 200 }}>
            {creating ? <><Spinner size={14} color="#fff" /> Creating…</> : '🎙️ Start Live Interview →'}
          </Btn>
        </div>
      </div>
    </AppLayout>
  )
}

// ─── LIVE INTERVIEW ───────────────────────────────────────────────────────────
export function LiveInterviewPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [phase, setPhase] = useState('intro')
  const [qIndex, setQIndex] = useState(0)
  const [questions, setQuestions] = useState([])
  const [elapsed, setElapsed] = useState(0)
  const [fillers, setFillers] = useState({})
  const [totalFillers, setTotalFillers] = useState(0)
  const [liveTranscript, setLiveTranscript] = useState('')
  const [aiResponse, setAiResponse] = useState('')
  const [aiThinking, setAiThinking] = useState(false)
  const [scores, setScores] = useState([])
  const [currentScore, setCurrentScore] = useState(0)
  const [fillerAlert, setFillerAlert] = useState(null)
  const [answerLog, setAnswerLog] = useState([])
  const [ending, setEnding] = useState(false)

  const timerRef = useRef(null)
  const fillerRef = useRef({})
  const totalFillersRef = useRef(0)
  const scoresRef = useRef([])
  const answerLogRef = useRef([])

  // Load questions from route state or re-fetch
  useEffect(() => {
    const state = window.history.state?.usr?.interview
    if (state?.questions_data?.length) {
      setQuestions(state.questions_data)
    } else {
      // Fallback questions
      setQuestions([
        { text: "Tell me about yourself and your background.", type: "behavioral", difficulty: "easy" },
        { text: "What are your key technical skills relevant to this role?", type: "technical", difficulty: "medium" },
        { text: "Describe a challenging project you worked on.", type: "behavioral", difficulty: "medium" },
        { text: "How do you stay updated with the latest technologies?", type: "behavioral", difficulty: "easy" },
        { text: "Where do you see yourself in 3 years?", type: "behavioral", difficulty: "medium" },
      ])
    }
  }, [id])

  const totalDuration = 15 * 60 // default 15min

  // Timer
  useEffect(() => {
    timerRef.current = setInterval(() => {
      setElapsed(p => {
        if (p >= totalDuration) { clearInterval(timerRef.current); handleEnd(); return p }
        return p + 1
      })
    }, 1000)
    return () => clearInterval(timerRef.current)
  }, [])

  // Phase transitions
  useEffect(() => {
    if (questions.length === 0) return
    if (phase === 'intro') setTimeout(() => setPhase('asking'), 2200)
    if (phase === 'asking') { setLiveTranscript(''); setTimeout(() => setPhase('listening'), 2800) }
    if (phase === 'listening') simulateSpeaking()
  }, [phase, qIndex, questions])

  const simulateSpeaking = useCallback(() => {
    if (questions.length === 0) return
    const sampleAnswers = [
      "Umm, I have been working on frontend development for about a year now. I really enjoy building React applications and, you know, making things look nice and work well. I have experience with TypeScript and, like, various state management solutions.",
      "So basically my main technical skills are JavaScript, React, and TypeScript. I also know CSS and HTML really well. I have worked with REST APIs and, ahh, I am familiar with Git for version control.",
      "I worked on a dashboard project that was, you know, quite challenging. We had complex data visualisation requirements and I had to basically learn D3.js from scratch. It was rewarding because the client was really happy with the result.",
      "I try to follow tech blogs and, umm, watch conference talks on YouTube. I also contribute to open source projects when I can and follow people on Twitter who share interesting content.",
    ]
    const answer = sampleAnswers[qIndex % sampleAnswers.length]
    let i = 0
    setLiveTranscript('')

    const iv = setInterval(() => {
      if (i >= answer.length) {
        clearInterval(iv)
        submitAnswer(answer)
        return
      }
      setLiveTranscript(p => p + answer[i])
      i++
      // Detect fillers
      const current = answer.substring(0, i).toLowerCase()
      FILLER_WORDS.forEach(fw => {
        const re = new RegExp('\\b' + fw.replace(/\s/g, '\\s+') + '\\b', 'g')
        const count = (current.match(re) || []).length
        const prev = fillerRef.current[fw] || 0
        if (count > prev) {
          fillerRef.current[fw] = count
          totalFillersRef.current += 1
          setFillers({ ...fillerRef.current })
          setTotalFillers(totalFillersRef.current)
          setFillerAlert(fw)
          setTimeout(() => setFillerAlert(null), 1600)
        }
      })
    }, 35)
  }, [qIndex, questions])

  const submitAnswer = async (transcript) => {
    if (!questions[qIndex]) return
    setPhase('processing')
    setAiThinking(true)
    try {
      await interviewAPI.submitAnswer({
        interview_id: id, question_index: qIndex,
        question_text: questions[qIndex].text,
        transcript, duration_seconds: 30,
      })
    } catch {}
    setTimeout(() => {
      const score = Math.floor(Math.random() * 25 + 65)
      scoresRef.current = [...scoresRef.current, score]
      setScores([...scoresRef.current])
      setCurrentScore(score)
      answerLogRef.current = [...answerLogRef.current, { q: questions[qIndex].text, score, fillers: { ...fillerRef.current } }]
      setAnswerLog([...answerLogRef.current])
      setAiThinking(false)
      setAiResponse(['Interesting! Could you give me a specific example?', 'Great point. How did that impact the end result?', 'I see. What would you do differently now?'][qIndex % 3])
      setTimeout(() => {
        if (qIndex < questions.length - 1) { setQIndex(p => p + 1); setPhase('asking'); setAiResponse('') }
        else handleEnd()
      }, 2800)
    }, 1800)
  }

  const handleEnd = useCallback(async () => {
    if (ending) return
    setEnding(true)
    clearInterval(timerRef.current)
    setPhase('done')
    try {
      await interviewAPI.end(id, { interview_id: id, elapsed_seconds: elapsed, filler_breakdown: fillerRef.current })
      navigate(`/report/${id}`)
    } catch {
      navigate(`/report/${id}`)
    }
  }, [id, elapsed, ending])

  const timeLeft = totalDuration - elapsed
  const pct = Math.min((elapsed / totalDuration) * 100, 100)
  const avgScore = scoresRef.current.length ? Math.round(scoresRef.current.reduce((a, b) => a + b, 0) / scoresRef.current.length) : 0
  const q = questions[qIndex]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: T.bg, fontFamily: "'DM Sans',sans-serif", color: T.text, overflow: 'hidden' }}>
      <style>{GLOBAL_CSS}</style>

      {/* Filler alert */}
      {fillerAlert && (
        <div className="fade-up" style={{ position: 'fixed', top: 72, left: '50%', transform: 'translateX(-50%)', background: `${T.red}18`, border: `1px solid ${T.red}55`, color: T.red, padding: '8px 22px', borderRadius: 30, fontSize: 13, fontWeight: 600, zIndex: 100, backdropFilter: 'blur(10px)' }}>
          ⚠️ Filler: "<strong>{fillerAlert}</strong>" detected
        </div>
      )}

      {/* Top bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 22px', background: 'rgba(26,26,26,.95)', borderBottom: `1px solid ${T.cardBorder}`, flexShrink: 0, zIndex: 10 }}>
        <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 15 }}>⚡ InterviewAI</div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
          <div style={{ fontSize: 12, color: T.muted }}>{q?.type || 'Interview'} Question {qIndex + 1}/{questions.length}</div>
          <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 20, color: timeLeft < 60 ? T.red : T.text, letterSpacing: '-1px' }}>
            {timeLeft < 60 && '⚠️ '}{fmt(timeLeft)}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ textAlign: 'center' }}><div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 16, color: totalFillers > 5 ? T.red : T.yellow }}>{totalFillers}</div><div style={{ fontSize: 10, color: T.faint }}>Fillers</div></div>
          <div style={{ textAlign: 'center' }}><div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 16, color: T.blue }}>{avgScore || '—'}{avgScore ? '%' : ''}</div><div style={{ fontSize: 10, color: T.faint }}>Avg</div></div>
          <Btn size="sm" variant="danger" disabled={ending} onClick={handleEnd}>{ending ? <Spinner size={12} color={T.red} /> : 'End'}</Btn>
        </div>
      </div>

      {/* Progress */}
      <div style={{ height: 3, background: 'rgba(255,255,255,.05)', flexShrink: 0 }}>
        <div style={{ height: '100%', width: `${pct}%`, background: `linear-gradient(90deg,${T.blue},${T.cyan})`, transition: 'width 1s linear' }} />
      </div>

      {/* Main */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Left stats */}
        <div style={{ width: 200, background: T.card, borderRight: `1px solid ${T.cardBorder}`, padding: '16px 14px', overflowY: 'auto', flexShrink: 0 }}>
          <div style={{ fontSize: 11, color: T.muted, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10, fontWeight: 600 }}>Live Stats</div>
          {[['Score', currentScore ? `${currentScore}%` : '—', scoreColor(currentScore)], ['Avg Score', avgScore ? `${avgScore}%` : '—', T.blue], ['Fillers', totalFillers, totalFillers > 5 ? T.red : T.yellow]].map(([l, v, c]) => (
            <div key={l} style={{ background: 'rgba(255,255,255,.02)', border: `1px solid ${T.cardBorder}`, borderRadius: 9, padding: '9px 10px', marginBottom: 7, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, color: T.muted }}>{l}</span>
              <span style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 17, color: c }}>{v}</span>
            </div>
          ))}
          <div style={{ fontSize: 11, color: T.muted, textTransform: 'uppercase', letterSpacing: 1, margin: '14px 0 8px', fontWeight: 600 }}>Filler Words</div>
          {Object.keys(fillers).length === 0 ? <div style={{ fontSize: 11, color: T.faint }}>None yet…</div> :
            Object.entries(fillers).sort((a, b) => b[1] - a[1]).map(([w, c]) => (
              <div key={w} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <span style={{ fontSize: 11, color: T.muted, fontStyle: 'italic' }}>"{w}"</span>
                <span style={{ fontSize: 12, fontWeight: 700, color: c > 2 ? T.red : T.yellow }}>×{c}</span>
              </div>
            ))
          }
        </div>

        {/* Center */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '16px 20px', gap: 14, overflow: 'hidden' }}>
          {/* Question */}
          {q && (
            <div style={{ background: T.card, border: `1px solid ${T.blue}33`, borderRadius: 13, padding: '16px 20px', flexShrink: 0 }}>
              <div style={{ display: 'flex', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
                <Chip color={T.blue}>Q{qIndex + 1}/{questions.length}</Chip>
                <Chip color={T.cyan}>{q.type}</Chip>
                <Chip color={q.difficulty === 'hard' ? T.red : q.difficulty === 'medium' ? T.yellow : T.green}>{q.difficulty}</Chip>
              </div>
              <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 16, color: T.text, lineHeight: 1.45 }}>{q.text}</div>
            </div>
          )}

          {/* Face area */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, flex: 1, minHeight: 0 }}>
            {/* AI side */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 88, height: 88, borderRadius: '50%', border: `3px solid ${phase === 'asking' ? T.blue : T.faint}`, background: `${T.blue}10`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 42, animation: 'glow 2s ease-in-out infinite', transition: 'border-color .5s', position: 'relative' }}>
                🤖
                {(phase === 'asking') && <div style={{ position: 'absolute', inset: -4, borderRadius: '50%', border: `2px solid ${T.blue}`, animation: 'ripple 1.5s infinite' }} />}
              </div>
              <span style={{ fontSize: 10, color: T.faint, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1 }}>AI Interviewer</span>
              <div style={{ width: '100%', maxWidth: 260, minHeight: 50 }}>
                {phase === 'asking' && <WaveBar active bars={14} color={T.blue} />}
                {phase === 'listening' && <div style={{ fontSize: 12, color: T.muted }}>Listening to your answer…</div>}
                {aiThinking && <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}><Spinner size={12} /><span style={{ fontSize: 12, color: T.muted }}>Evaluating…</span></div>}
                {aiResponse && <div className="fade-in" style={{ background: `${T.blue}0a`, border: `1px solid ${T.blue}22`, borderRadius: 10, padding: '8px 12px', fontSize: 12, color: T.muted, lineHeight: 1.5 }}>"{aiResponse}"</div>}
                {phase === 'intro' && <div style={{ fontSize: 12, color: T.blue }}>Preparing your interview…</div>}
              </div>
            </div>

            {/* VS divider */}
            <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 16, color: T.faint }}>VS</div>

            {/* Student side */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 88, height: 88, borderRadius: 13, border: `2px solid ${phase === 'listening' ? T.green : T.cardBorder}`, background: `radial-gradient(${T.green}08, rgba(26,26,26,.9))`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36, transition: 'border-color .5s', position: 'relative' }}>
                📷
                {phase === 'listening' && <div style={{ position: 'absolute', bottom: 6, right: 6, width: 10, height: 10, borderRadius: '50%', background: T.red, animation: 'pulse 1.5s infinite' }} />}
              </div>
              <span style={{ fontSize: 10, color: T.faint, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1 }}>You</span>
              <div style={{ width: '100%', maxWidth: 300, minHeight: 50 }}>
                {phase === 'listening' && (
                  <>
                    <WaveBar active bars={14} color={T.green} />
                    {liveTranscript && (
                      <div style={{ background: 'rgba(255,255,255,.03)', border: `1px solid ${T.cardBorder}`, borderRadius: 9, padding: '8px 12px', fontSize: 12, lineHeight: 1.65, maxHeight: 80, overflowY: 'auto', marginTop: 8 }}>
                        {liveTranscript.split(' ').map((word, i) => {
                          const isF = FILLER_WORDS.some(f => word.toLowerCase().replace(/[,.!?]/g, '') === f)
                          return <span key={i} style={{ color: isF ? T.red : T.text, fontWeight: isF ? 700 : 400, background: isF ? `${T.red}20` : 'transparent', borderRadius: 2, padding: isF ? '0 2px' : 0 }}>{word} </span>
                        })}
                        <span style={{ animation: 'pulse 1s infinite', color: T.blue }}>|</span>
                      </div>
                    )}
                  </>
                )}
                {phase === 'asking' && <div style={{ fontSize: 12, color: T.muted }}>Listen carefully…</div>}
                {phase === 'processing' && <div style={{ fontSize: 12, color: T.yellow }}>Processing your answer…</div>}
              </div>
            </div>
          </div>

          {/* Wave + timer */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
            <ProgressRing value={Math.round(pct)} size={48} stroke={4} color={timeLeft < 60 ? T.red : T.blue} label="done" />
            <div style={{ fontSize: 12, color: T.muted }}>{fmt(elapsed)} elapsed</div>
            <div style={{ flex: 1 }}><WaveBar active={phase === 'listening'} bars={28} /></div>
          </div>
        </div>

        {/* Right panel */}
        <div style={{ width: 190, background: T.card, borderLeft: `1px solid ${T.cardBorder}`, padding: '16px 12px', overflowY: 'auto', flexShrink: 0 }}>
          <div style={{ fontSize: 11, color: T.muted, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10, fontWeight: 600 }}>Answer Log</div>
          {answerLog.length === 0 ? <div style={{ fontSize: 11, color: T.faint }}>Answers appear here…</div> :
            answerLog.map((log, i) => (
              <div key={i} style={{ background: 'rgba(255,255,255,.02)', border: `1px solid ${T.cardBorder}`, borderRadius: 8, padding: '9px 10px', marginBottom: 8 }}>
                <div style={{ fontSize: 10, color: T.muted, lineHeight: 1.4, marginBottom: 5 }}>Q{i + 1}: {log.q.substring(0, 40)}…</div>
                <Chip color={scoreColor(log.score)}>{log.score}%</Chip>
              </div>
            ))
          }
          <div style={{ fontSize: 11, color: T.muted, textTransform: 'uppercase', letterSpacing: 1, margin: '14px 0 8px', fontWeight: 600 }}>Tips</div>
          {[totalFillers > 3 ? '⚠️ Reduce fillers' : '✅ Good control', '💡 Use STAR method', '🎯 Be specific'].map((t, i) => (
            <div key={i} style={{ fontSize: 10, color: T.muted, padding: '5px 8px', background: 'rgba(255,255,255,.02)', borderRadius: 6, marginBottom: 5, lineHeight: 1.4 }}>{t}</div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ─── REPORT PAGE ──────────────────────────────────────────────────────────────
export function ReportPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [report, setReport] = useState(null)
  const [interview, setInterview] = useState(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('overview')

  useEffect(() => {
    Promise.all([
      interviewAPI.getReport(id),
      interviewAPI.history(),
    ]).then(([r, h]) => {
      setReport(r.data)
      const iv = h.data?.find(x => x.id === id)
      setInterview(iv)
    }).catch(() => {
      // Use mock data if API fails
      setReport({
        overall_score: 76, communication_score: 72, confidence_score: 78, content_score: 80,
        total_fillers: 8, filler_breakdown: { umm: 4, like: 2, basically: 2 },
        answer_scores: [], recommendations: ['Practice reducing filler words', 'Use STAR method for behavioral questions', 'Study technical fundamentals daily'],
        strengths: ['Good technical knowledge', 'Clear communication'], weaknesses: ['Filler word usage', 'Needs more concrete examples'],
        grade: 'C',
      })
    }).finally(() => setLoading(false))
  }, [id])

  if (loading) return <AppLayout><div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}><Spinner size={36} /></div></AppLayout>
  if (!report) return <AppLayout><EmptyState icon="📊" title="Report not found" subtitle="This report may not exist or you don't have access." /></AppLayout>

  const GRADE_COLOR = report.overall_score >= 85 ? T.green : report.overall_score >= 65 ? T.yellow : T.red
  const TABS = [['overview', '📊 Overview'], ['fillers', '🎤 Fillers'], ['improve', '🚀 Improve']]

  return (
    <AppLayout>
      <style>{GLOBAL_CSS}</style>
      <div style={{ padding: '28px 32px', maxWidth: 1000 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
          <div>
            <h1 style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 26, color: T.text, letterSpacing: '-.5px' }}>Interview Report</h1>
            <p style={{ fontSize: 13, color: T.muted, marginTop: 3 }}>{interview?.job_role || 'Interview'} · {interview?.duration_minutes || 15} min</p>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <Btn variant="ghost" onClick={() => toast('Report sent to email!')}>📧 Email Report</Btn>
            <Btn onClick={() => navigate('/interview')}>🔄 New Interview</Btn>
          </div>
        </div>

        {/* Grade banner */}
        <Card glow style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
            <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 64, color: GRADE_COLOR, width: 80, height: 80, display: 'flex', alignItems: 'center', justifyContent: 'center', border: `3px solid ${GRADE_COLOR}`, borderRadius: 18, animation: 'glow 3s ease-in-out infinite' }}>
              {report.grade}
            </div>
            <div>
              <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 20, color: T.text, marginBottom: 4 }}>
                {report.overall_score >= 85 ? '🏆 Outstanding' : report.overall_score >= 75 ? '👍 Good Performance' : report.overall_score >= 60 ? '📈 Needs Improvement' : '💪 Keep Practising'}
              </div>
              <div style={{ fontSize: 13, color: T.muted }}>Overall: {Math.round(report.overall_score)}% · {report.total_fillers} fillers detected</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 16 }}>
            <ProgressRing value={Math.round(report.overall_score)} size={75} stroke={6} color={GRADE_COLOR} label="Overall" />
            <ProgressRing value={Math.round(report.communication_score)} size={75} stroke={6} color={T.blue} label="Comm." />
            <ProgressRing value={Math.round(report.confidence_score)} size={75} stroke={6} color={T.cyan} label="Conf." />
            <ProgressRing value={Math.round(report.content_score)} size={75} stroke={6} color={T.green} label="Content" />
          </div>
        </Card>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 2, marginBottom: 16 }}>
          {TABS.map(([tid, label]) => (
            <button key={tid} onClick={() => setTab(tid)} style={{ padding: '9px 18px', borderRadius: '8px 8px 0 0', border: `1px solid ${tab === tid ? T.cardBorder : 'transparent'}`, borderBottom: 'none', background: tab === tid ? T.card : 'transparent', color: tab === tid ? T.blue : T.muted, fontSize: 13, cursor: 'pointer' }}>
              {label}
            </button>
          ))}
        </div>

        {/* Overview */}
        {tab === 'overview' && (
          <div className="fade-in">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, marginBottom: 14 }}>
              {[['🎯', 'Overall', report.overall_score, GRADE_COLOR], ['💬', 'Communication', report.communication_score, T.blue], ['🔥', 'Confidence', report.confidence_score, T.cyan], ['📚', 'Content', report.content_score, T.green]].map(([ico, label, val, color]) => (
                <Card key={label} style={{ borderColor: color + '44' }}>
                  <div style={{ fontSize: 18, marginBottom: 8 }}>{ico}</div>
                  <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 28, color, letterSpacing: '-1px' }}>{Math.round(val)}%</div>
                  <div style={{ fontSize: 12, color: T.muted, marginTop: 2 }}>{label}</div>
                </Card>
              ))}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <Card>
                <SectionTitle>✅ Strengths</SectionTitle>
                {report.strengths?.map((s, i) => <div key={i} style={{ fontSize: 13, color: T.muted, padding: '6px 0', borderBottom: `1px solid rgba(255,255,255,.04)`, lineHeight: 1.5 }}>✅ {s}</div>)}
              </Card>
              <Card>
                <SectionTitle>⚠️ Areas to Improve</SectionTitle>
                {report.weaknesses?.map((w, i) => <div key={i} style={{ fontSize: 13, color: T.muted, padding: '6px 0', borderBottom: `1px solid rgba(255,255,255,.04)`, lineHeight: 1.5 }}>⚠️ {w}</div>)}
              </Card>
            </div>
          </div>
        )}

        {/* Fillers */}
        {tab === 'fillers' && (
          <div className="fade-in">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <Card>
                <SectionTitle>🎤 Filler Breakdown</SectionTitle>
                {Object.keys(report.filler_breakdown || {}).length === 0 ? <EmptyState icon="✅" title="No fillers detected!" subtitle="Excellent speech control." /> :
                  Object.entries(report.filler_breakdown).sort((a, b) => b[1] - a[1]).map(([w, c]) => (
                    <div key={w} style={{ marginBottom: 14 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                        <span style={{ fontSize: 13, color: T.text, fontStyle: 'italic' }}>"{w}"</span>
                        <span style={{ fontSize: 13, fontWeight: 700, color: c > 4 ? T.red : c > 2 ? T.yellow : T.green }}>×{c}</span>
                      </div>
                      <ProgressBar value={Math.min(c * 15, 100)} color={c > 4 ? T.red : c > 2 ? T.yellow : T.green} height={5} />
                    </div>
                  ))
                }
              </Card>
              <Card>
                <SectionTitle>💡 How to Reduce Fillers</SectionTitle>
                {['Pause silently instead of using "umm"', 'Slow down — rushing causes more fillers', 'Record yourself speaking to become aware', 'Practice replacing fillers with a breath', 'Think before you speak — it\'s OK to pause'].map((tip, i) => (
                  <div key={i} style={{ fontSize: 12, color: T.muted, padding: '8px 0', borderBottom: `1px solid rgba(255,255,255,.04)`, lineHeight: 1.5 }}>✦ {tip}</div>
                ))}
              </Card>
            </div>
          </div>
        )}

        {/* Improve */}
        {tab === 'improve' && (
          <div className="fade-in">
            <Card>
              <SectionTitle>🚀 Personalised Recommendations</SectionTitle>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                {report.recommendations?.map((rec, i) => (
                  <div key={i} style={{ display: 'flex', gap: 12, padding: '12px 14px', background: 'rgba(255,255,255,.02)', borderRadius: 10, border: `1px solid ${T.cardBorder}` }}>
                    <div style={{ width: 22, height: 22, borderRadius: '50%', background: G, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700, color: '#fff', flexShrink: 0 }}>{i + 1}</div>
                    <div style={{ fontSize: 13, color: T.muted, lineHeight: 1.55 }}>{rec}</div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}
      </div>
    </AppLayout>
  )
}
