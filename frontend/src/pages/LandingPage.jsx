import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { T, G, GLOBAL_CSS } from '../utils/theme'

// ─── Animated counter ─────────────────────────────────────────────────────
function Counter({ target, suffix = '' }) {
  const [n, setN] = useState(0)
  const ref = useRef(null)
  const done = useRef(false)
  useEffect(() => {
    const ob = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !done.current) {
        done.current = true
        const num = parseInt(target.replace(/\D/g, ''))
        let v = 0
        const step = Math.ceil(num / 60)
        const t = setInterval(() => {
          v += step
          if (v >= num) { setN(num); clearInterval(t) } else setN(v)
        }, 22)
      }
    }, { threshold: 0.5 })
    if (ref.current) ob.observe(ref.current)
    return () => ob.disconnect()
  }, [target])
  return <span ref={ref}>{n}{target.includes('+') ? '+' : target.includes('x') ? 'x' : ''}{suffix}</span>
}

// ─── Nav link ──────────────────────────────────────────────────────────────
function NavLink({ children, href = '#' }) {
  return (
    <a href={href} style={{ color: T.muted, fontSize: 14, fontWeight: 500, textDecoration: 'none', transition: 'color .2s' }}
      onMouseEnter={e => e.target.style.color = T.blue}
      onMouseLeave={e => e.target.style.color = T.muted}>
      {children}
    </a>
  )
}

const FEATURES = [
  { icon: '🎙️', title: 'Face-to-Face AI Interview', desc: 'Interview with a real AI avatar that speaks, listens, and responds just like a human interviewer would.', color: T.blue },
  { icon: '🧠', title: 'Smart Question Engine', desc: 'AI generates personalised questions tailored to your resume, target role, and experience level automatically.', color: T.neon },
  { icon: '💬', title: 'Real-Time Filler Detection', desc: 'Live counter tracks every "umm", "ahh", "like" and "basically" as you speak, with instant on-screen alerts.', color: T.yellow },
  { icon: '📄', title: 'ATS Resume Booster', desc: 'Upload your resume for an instant ATS score, keyword analysis, and actionable improvement suggestions.', color: T.green },
  { icon: '📊', title: 'Detailed Score Report', desc: 'Full breakdown across communication, confidence, and content. Plus a personalised improvement roadmap.', color: T.cyan },
  { icon: '🎯', title: 'Role-Specific Prep', desc: 'Frontend, Data Science, PM, Design — every interview is customised to your exact target role and stack.', color: T.purple || '#A855F7' },
]

const HOW_STEPS = [
  { num: '01', title: 'Upload Your Resume', desc: 'Drop your PDF resume. Our AI instantly reads it, extracts skills, and calculates your ATS score.' },
  { num: '02', title: 'Configure Your Interview', desc: 'Choose your target job role and interview duration — 5, 10, 15, or 20 minutes.' },
  { num: '03', title: 'Start Face-to-Face', desc: 'Your AI interviewer speaks questions aloud. You answer via microphone, just like the real thing.' },
  { num: '04', title: 'Get Your Full Report', desc: 'Receive instant scores, filler word analysis, and a personalised improvement plan.' },
]

const TESTIMONIALS = [
  { name: 'Priya M.', role: 'Software Engineer @ Google', quote: 'InterviewAI helped me go from nervous wreck to confident candidate. Got my dream job in just 3 weeks!', rating: 5, avatar: 'PM' },
  { name: 'Rahul K.', role: 'Data Scientist @ Amazon', quote: 'The filler word detector was a game changer. I had no idea I was saying "basically" every sentence!', rating: 5, avatar: 'RK' },
  { name: 'Sara L.', role: 'Product Manager @ Flipkart', quote: 'Best interview prep tool I have used. The AI follow-up questions felt like a real senior interviewer.', rating: 5, avatar: 'SL' },
]

const PRICING = [
  {
    name: 'Free', price: '₹0', period: 'forever', color: T.muted,
    features: ['3 AI interviews / month', 'Basic score report', 'Resume ATS check', '5 min max duration'],
    cta: 'Start Free',
  },
  {
    name: 'Pro', price: '₹499', period: '/month', color: T.blue, popular: true,
    features: ['Unlimited AI interviews', 'Full detailed report', 'Filler word tracking', 'All durations (5–20 min)', 'Priority AI questions', 'Email report delivery'],
    cta: 'Start Pro',
  },
  {
    name: 'Campus', price: '₹199', period: '/student/mo', color: T.green,
    features: ['Everything in Pro', 'Bulk student accounts', 'Admin dashboard', 'Progress analytics', 'Custom job roles', 'Dedicated support'],
    cta: 'Contact Us',
  },
]

const STATS = [
  { value: '50K+', label: 'Students Trained' },
  { value: '94%', label: 'Improved Confidence' },
  { value: '3x', label: 'More Interview Calls' },
  { value: '200+', label: 'Job Roles Covered' },
]

export default function LandingPage() {
  const navigate = useNavigate()
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [activeStep, setActiveStep] = useState(0)

  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 50)
    window.addEventListener('scroll', h)
    return () => window.removeEventListener('scroll', h)
  }, [])

  useEffect(() => {
    const t = setInterval(() => setActiveStep(p => (p + 1) % HOW_STEPS.length), 2800)
    return () => clearInterval(t)
  }, [])

  const scrollTo = id => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
    setMenuOpen(false)
  }

  return (
    <div style={{ background: T.bg, color: T.text, fontFamily: "'DM Sans', sans-serif", overflowX: 'hidden' }}>
      <style>{GLOBAL_CSS + `
        @keyframes heroFloat { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-10px)} }
        @keyframes gradientShift { 0%{background-position:0% 50%} 50%{background-position:100% 50%} 100%{background-position:0% 50%} }
        .hero-glow { animation: heroFloat 4s ease-in-out infinite; }
        .grad-btn:hover { opacity: 0.88; transform: translateY(-1px); box-shadow: 0 8px 30px ${T.blue}44 !important; }
        .ghost-btn:hover { background: rgba(255,255,255,.07) !important; color: ${T.text} !important; }
        .feat-card:hover { border-color: var(--c) !important; background: rgba(26,26,26,.95) !important; transform: translateY(-3px); }
        .test-card:hover { border-color: ${T.blue}44 !important; }
        .nav-link-hover:hover { color: ${T.blue} !important; }
        * { transition-property: transform, opacity, box-shadow, border-color, background; transition-duration: .2s; }
      `}</style>

      {/* ── BG Glows ── */}
      <div style={{ position: 'fixed', top: '-15%', right: '-8%', width: 600, height: 600, background: `radial-gradient(circle, ${T.blue}0e 0%, transparent 70%)`, pointerEvents: 'none', zIndex: 0 }} />
      <div style={{ position: 'fixed', bottom: '-10%', left: '-8%', width: 500, height: 500, background: `radial-gradient(circle, ${T.neon}0a 0%, transparent 70%)`, pointerEvents: 'none', zIndex: 0 }} />
      <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundImage: `linear-gradient(${T.blue}05 1px, transparent 1px), linear-gradient(90deg, ${T.blue}05 1px, transparent 1px)`, backgroundSize: '60px 60px', pointerEvents: 'none', zIndex: 0 }} />

      {/* ═══ NAVBAR ═══ */}
      <nav style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100, padding: '0 24px', transition: 'all .3s', ...(scrolled ? { background: 'rgba(15,15,15,.92)', backdropFilter: 'blur(20px)', borderBottom: `1px solid ${T.cardBorder}` } : {}) }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 68 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }} onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <span style={{ fontSize: 22 }}>⚡</span>
            <span style={{ fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 20, background: G, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>InterviewAI</span>
          </div>
          <div style={{ display: 'flex', gap: 32 }}>
            {[['Features', 'features'], ['How It Works', 'how'], ['Pricing', 'pricing'], ['Testimonials', 'testimonials']].map(([l, id]) => (
              <button key={id} onClick={() => scrollTo(id)} className="nav-link-hover" style={{ background: 'none', border: 'none', color: T.muted, fontSize: 14, fontWeight: 500, cursor: 'pointer', padding: 0 }}>{l}</button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <button onClick={() => navigate('/login')} className="ghost-btn" style={{ background: 'transparent', border: `1px solid ${T.cardBorder}`, color: T.text, padding: '8px 18px', borderRadius: 8, fontSize: 13, cursor: 'pointer', fontWeight: 500 }}>Log In</button>
            <button onClick={() => navigate('/register')} className="grad-btn" style={{ background: G, border: 'none', color: '#fff', padding: '9px 20px', borderRadius: 8, fontSize: 13, cursor: 'pointer', fontWeight: 700, boxShadow: `0 4px 16px ${T.blue}33` }}>Get Started Free</button>
          </div>
        </div>
      </nav>

      {/* ═══ HERO ═══ */}
      <section style={{ position: 'relative', zIndex: 1, maxWidth: 1200, margin: '0 auto', padding: '148px 24px 80px', textAlign: 'center' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: `${T.blue}12`, border: `1px solid ${T.blue}33`, color: T.blue, padding: '6px 16px', borderRadius: 100, fontSize: 12, fontWeight: 600, marginBottom: 32, letterSpacing: .5 }}>
          <span style={{ width: 7, height: 7, borderRadius: '50%', background: T.blue, display: 'inline-block', animation: 'pulse 2s infinite' }} />
          AI-Powered Interview Coach for Students
        </div>

        <h1 style={{ fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 'clamp(44px,8vw,88px)', lineHeight: 1.04, letterSpacing: '-2.5px', color: T.text, marginBottom: 24 }}>
          Ace Your Next<br />
          <span style={{ background: G, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Job Interview</span><br />
          With AI
        </h1>

        <p style={{ fontSize: 18, color: T.muted, maxWidth: 580, margin: '0 auto 40px', lineHeight: 1.75 }}>
          Practice face-to-face with an AI interviewer that speaks, listens, detects filler words in real time, and gives you a full score — just like the real thing.
        </p>

        <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 72 }}>
          <button onClick={() => navigate('/register')} className="grad-btn" style={{ background: G, border: 'none', color: '#fff', padding: '15px 36px', borderRadius: 10, fontSize: 16, cursor: 'pointer', fontWeight: 700, boxShadow: `0 6px 24px ${T.blue}44` }}>
            Start Free Interview →
          </button>
          <button onClick={() => scrollTo('how')} className="ghost-btn" style={{ background: 'rgba(255,255,255,.04)', border: `1px solid ${T.cardBorder}`, color: T.text, padding: '15px 36px', borderRadius: 10, fontSize: 16, cursor: 'pointer', fontWeight: 500 }}>
            ▶ See How It Works
          </button>
        </div>

        {/* Interview preview card */}
        <div className="hero-glow" style={{ maxWidth: 740, margin: '0 auto', background: T.card, border: `1px solid ${T.cardBorder}`, borderRadius: 20, overflow: 'hidden', boxShadow: `0 40px 80px rgba(0,0,0,.5), 0 0 0 1px ${T.blue}0f` }}>
          {/* Window bar */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '13px 18px', borderBottom: `1px solid ${T.cardBorder}`, background: 'rgba(255,255,255,.02)' }}>
            {['#EF4444', '#FACC15', '#22C55E'].map(c => <div key={c} style={{ width: 10, height: 10, borderRadius: '50%', background: c }} />)}
            <span style={{ marginLeft: 'auto', fontSize: 11, color: T.faint }}>Live Interview Session</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1px 1fr', gap: 0, padding: '22px 20px', minHeight: 200, alignItems: 'center' }}>
            {/* AI side */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 72, height: 72, borderRadius: '50%', border: `2px solid ${T.blue}55`, background: `${T.blue}0f`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 34, animation: 'heroFloat 3s ease-in-out infinite' }}>🤖</div>
              <span style={{ fontSize: 10, color: T.faint, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1 }}>AI Interviewer</span>
              <div style={{ background: `${T.blue}0f`, border: `1px solid ${T.blue}22`, borderRadius: 10, padding: '9px 14px', fontSize: 13, color: '#C0D8E8', lineHeight: 1.55, textAlign: 'left', maxWidth: 220 }}>
                "Tell me about a challenging project you worked on and how you overcame it…"
              </div>
            </div>
            {/* Divider */}
            <div style={{ background: T.cardBorder, height: 140, width: 1 }} />
            {/* Student side */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 72, height: 72, borderRadius: 12, background: 'rgba(255,255,255,.04)', border: `1px solid ${T.cardBorder}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                <span style={{ fontSize: 28 }}>📷</span>
                <span style={{ fontSize: 9, color: T.faint }}>Your Camera</span>
              </div>
              <span style={{ fontSize: 10, color: T.faint, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1 }}>You</span>
              <div style={{ background: `${T.red}0a`, border: `1px solid ${T.red}22`, borderRadius: 10, padding: '8px 12px', width: '100%', maxWidth: 200 }}>
                <span style={{ fontSize: 10, color: T.red, fontWeight: 700, display: 'block', marginBottom: 5 }}>Filler Words Detected</span>
                <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                  {['umm ×3', 'like ×2', 'basically ×1'].map(f => (
                    <span key={f} style={{ background: `${T.red}18`, border: `1px solid ${T.red}33`, borderRadius: 5, padding: '2px 8px', fontSize: 10, color: T.red }}>{f}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>
          {/* Footer wave */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '10px 18px', borderTop: `1px solid ${T.cardBorder}`, background: 'rgba(255,255,255,.01)' }}>
            <div style={{ display: 'flex', gap: 3, alignItems: 'center' }}>
              {[4,7,12,8,15,10,6,13,9,5,11,7,14,8,6].map((h, i) => (
                <div key={i} style={{ width: 3, background: T.blue, borderRadius: 2, height: h * 2, animation: `wave ${0.6 + (i % 5) * 0.15}s ease-in-out infinite`, animationDelay: `${i * 0.06}s` }} />
              ))}
            </div>
            <span style={{ fontSize: 12, color: T.blue, fontWeight: 500 }}>● Listening…</span>
            <span style={{ marginLeft: 'auto', fontSize: 11, color: T.faint }}>12:34 remaining</span>
          </div>
        </div>
      </section>

      {/* ═══ STATS ═══ */}
      <section style={{ position: 'relative', zIndex: 1, maxWidth: 1200, margin: '0 auto 100px', padding: '0 24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 2 }}>
          {STATS.map(s => (
            <div key={s.label} style={{ background: T.card, border: `1px solid ${T.cardBorder}`, padding: '30px 20px', textAlign: 'center' }}>
              <div style={{ fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 44, background: G, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', letterSpacing: '-2px' }}>
                <Counter target={s.value} />
              </div>
              <div style={{ fontSize: 13, color: T.muted, marginTop: 6 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ═══ FEATURES ═══ */}
      <section id="features" style={{ position: 'relative', zIndex: 1, maxWidth: 1200, margin: '0 auto 100px', padding: '0 24px', textAlign: 'center' }}>
        <div style={{ display: 'inline-block', background: `${T.blue}12`, border: `1px solid ${T.blue}33`, color: T.blue, padding: '4px 14px', borderRadius: 100, fontSize: 11, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 18 }}>Features</div>
        <h2 style={{ fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 'clamp(30px,5vw,52px)', letterSpacing: '-1.5px', color: T.text, marginBottom: 54, lineHeight: 1.1 }}>
          Everything You Need to<br /><span style={{ background: G, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Land the Job</span>
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16, textAlign: 'left' }}>
          {FEATURES.map(f => (
            <div key={f.title} className="feat-card" style={{ '--c': f.color, background: T.card, border: `1px solid ${T.cardBorder}`, borderRadius: 16, padding: '28px 26px', cursor: 'default' }}>
              <div style={{ width: 50, height: 50, borderRadius: 13, background: f.color + '18', border: `1px solid ${f.color}33`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, marginBottom: 16 }}>{f.icon}</div>
              <h3 style={{ fontFamily: "'Syne', sans-serif", fontWeight: 700, fontSize: 17, color: f.color, marginBottom: 10 }}>{f.title}</h3>
              <p style={{ fontSize: 14, color: T.muted, lineHeight: 1.7 }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ═══ HOW IT WORKS ═══ */}
      <section id="how" style={{ position: 'relative', zIndex: 1, maxWidth: 1200, margin: '0 auto 100px', padding: '0 24px', textAlign: 'center' }}>
        <div style={{ display: 'inline-block', background: `${T.green}12`, border: `1px solid ${T.green}33`, color: T.green, padding: '4px 14px', borderRadius: 100, fontSize: 11, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 18 }}>Process</div>
        <h2 style={{ fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 'clamp(30px,5vw,52px)', letterSpacing: '-1.5px', color: T.text, marginBottom: 54, lineHeight: 1.1 }}>
          How It <span style={{ background: G, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Works</span>
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 48, textAlign: 'left', alignItems: 'center' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {HOW_STEPS.map((s, i) => (
              <div key={i} onMouseEnter={() => setActiveStep(i)} onClick={() => setActiveStep(i)}
                style={{ display: 'flex', gap: 18, padding: '18px 18px', borderRadius: 12, cursor: 'pointer', border: `1px solid ${i === activeStep ? T.blue + '33' : 'transparent'}`, background: i === activeStep ? `${T.blue}0a` : 'transparent', transition: 'all .3s' }}>
                <div style={{ fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 28, color: i === activeStep ? T.blue : T.faint, minWidth: 46, transition: 'color .3s' }}>{s.num}</div>
                <div>
                  <div style={{ fontFamily: "'Syne', sans-serif", fontWeight: 700, fontSize: 17, color: T.text, marginBottom: 6 }}>{s.title}</div>
                  <div style={{ fontSize: 14, color: T.muted, lineHeight: 1.65 }}>{s.desc}</div>
                </div>
              </div>
            ))}
          </div>
          <div style={{ background: `${T.blue}08`, border: `1px solid ${T.blue}18`, borderRadius: 20, padding: '48px 40px', textAlign: 'center' }}>
            <div style={{ fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 84, background: G, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', letterSpacing: '-4px', lineHeight: 1, marginBottom: 20 }}>
              {HOW_STEPS[activeStep].num}
            </div>
            <div style={{ fontFamily: "'Syne', sans-serif", fontWeight: 700, fontSize: 22, color: T.text, marginBottom: 14 }}>{HOW_STEPS[activeStep].title}</div>
            <div style={{ fontSize: 15, color: T.muted, lineHeight: 1.7, maxWidth: 280, margin: '0 auto 28px' }}>{HOW_STEPS[activeStep].desc}</div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
              {HOW_STEPS.map((_, i) => (
                <div key={i} onClick={() => setActiveStep(i)} style={{ height: 6, borderRadius: 3, background: i === activeStep ? T.blue : T.faint, width: i === activeStep ? 24 : 8, cursor: 'pointer', transition: 'all .3s' }} />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ═══ TESTIMONIALS ═══ */}
      <section id="testimonials" style={{ position: 'relative', zIndex: 1, maxWidth: 1200, margin: '0 auto 100px', padding: '0 24px', textAlign: 'center' }}>
        <div style={{ display: 'inline-block', background: `${T.yellow}12`, border: `1px solid ${T.yellow}33`, color: T.yellow, padding: '4px 14px', borderRadius: 100, fontSize: 11, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 18 }}>Success Stories</div>
        <h2 style={{ fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 'clamp(30px,5vw,52px)', letterSpacing: '-1.5px', color: T.text, marginBottom: 54, lineHeight: 1.1 }}>
          Students Who <span style={{ background: G, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Landed Their Dream Jobs</span>
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16 }}>
          {TESTIMONIALS.map(t => (
            <div key={t.name} className="test-card" style={{ background: T.card, border: `1px solid ${T.cardBorder}`, borderRadius: 16, padding: '28px 24px', textAlign: 'left' }}>
              <div style={{ display: 'flex', gap: 4, marginBottom: 16 }}>
                {Array(t.rating).fill(0).map((_, i) => <span key={i} style={{ color: T.yellow, fontSize: 14 }}>★</span>)}
              </div>
              <p style={{ fontSize: 15, color: T.muted, lineHeight: 1.75, marginBottom: 20, fontStyle: 'italic' }}>"{t.quote}"</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 40, height: 40, borderRadius: '50%', background: G, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 700, color: '#fff', flexShrink: 0 }}>{t.avatar}</div>
                <div>
                  <div style={{ fontFamily: "'Syne', sans-serif", fontWeight: 700, fontSize: 14, color: T.text }}>{t.name}</div>
                  <div style={{ fontSize: 12, color: T.blue }}>{t.role}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ═══ PRICING ═══ */}
      <section id="pricing" style={{ position: 'relative', zIndex: 1, maxWidth: 1200, margin: '0 auto 100px', padding: '0 24px', textAlign: 'center' }}>
        <div style={{ display: 'inline-block', background: `${T.cyan}12`, border: `1px solid ${T.cyan}33`, color: T.cyan, padding: '4px 14px', borderRadius: 100, fontSize: 11, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 18 }}>Pricing</div>
        <h2 style={{ fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 'clamp(30px,5vw,52px)', letterSpacing: '-1.5px', color: T.text, marginBottom: 54, lineHeight: 1.1 }}>
          Simple, Honest <span style={{ background: G, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Pricing</span>
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16, alignItems: 'start' }}>
          {PRICING.map(p => (
            <div key={p.name} style={{ background: T.card, border: `2px solid ${p.popular ? T.blue : T.cardBorder}`, borderRadius: 18, padding: '32px 28px', position: 'relative', boxShadow: p.popular ? `0 0 40px ${T.blue}22` : 'none' }}>
              {p.popular && (
                <div style={{ position: 'absolute', top: -14, left: '50%', transform: 'translateX(-50%)', background: G, color: '#fff', padding: '4px 16px', borderRadius: 100, fontSize: 11, fontWeight: 700, whiteSpace: 'nowrap' }}>Most Popular</div>
              )}
              <div style={{ fontSize: 16, fontWeight: 700, color: p.color, marginBottom: 8, fontFamily: "'Syne', sans-serif" }}>{p.name}</div>
              <div style={{ fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 40, color: T.text, marginBottom: 4, letterSpacing: '-1px' }}>{p.price}</div>
              <div style={{ fontSize: 13, color: T.muted, marginBottom: 28 }}>{p.period}</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 28, textAlign: 'left' }}>
                {p.features.map(f => (
                  <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, color: T.muted }}>
                    <span style={{ color: p.color, fontWeight: 700, fontSize: 14, flexShrink: 0 }}>✓</span>{f}
                  </div>
                ))}
              </div>
              <button onClick={() => navigate('/register')} style={{ width: '100%', padding: '12px 0', borderRadius: 10, border: p.popular ? 'none' : `1px solid ${p.color}44`, background: p.popular ? G : `${p.color}12`, color: p.popular ? '#fff' : p.color, fontSize: 14, fontWeight: 700, cursor: 'pointer', boxShadow: p.popular ? `0 4px 20px ${T.blue}33` : 'none' }}>
                {p.cta}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* ═══ FINAL CTA ═══ */}
      <section style={{ position: 'relative', zIndex: 1, textAlign: 'center', padding: '90px 24px', borderTop: `1px solid ${T.cardBorder}`, borderBottom: `1px solid ${T.cardBorder}`, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: 600, height: 400, background: `radial-gradient(ellipse, ${T.blue}0e 0%, transparent 70%)`, pointerEvents: 'none' }} />
        <h2 style={{ fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 'clamp(36px,6vw,68px)', lineHeight: 1.1, letterSpacing: '-2px', color: T.text, marginBottom: 18, position: 'relative', zIndex: 1 }}>
          Ready to Crush<br />Your Interview?
        </h2>
        <p style={{ fontSize: 18, color: T.muted, maxWidth: 460, margin: '0 auto 38px', lineHeight: 1.65, position: 'relative', zIndex: 1 }}>
          Join 50,000+ students practising smarter and landing more jobs.
        </p>
        <button onClick={() => navigate('/register')} className="grad-btn" style={{ background: G, border: 'none', color: '#fff', padding: '16px 40px', borderRadius: 12, fontSize: 17, cursor: 'pointer', fontWeight: 700, boxShadow: `0 8px 32px ${T.blue}44`, position: 'relative', zIndex: 1 }}>
          Start Your Free Interview Now →
        </button>
        <p style={{ fontSize: 13, color: T.faint, marginTop: 16, position: 'relative', zIndex: 1 }}>No credit card required · Free forever plan available</p>
      </section>

      {/* ═══ FOOTER ═══ */}
      <footer style={{ position: 'relative', zIndex: 1, maxWidth: 1200, margin: '0 auto', padding: '48px 24px 28px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: 40, marginBottom: 40 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14, fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 18 }}>
              ⚡ <span style={{ background: G, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>InterviewAI</span>
            </div>
            <p style={{ fontSize: 14, color: T.muted, lineHeight: 1.7, maxWidth: 280 }}>The smartest way for students to prepare for their next job interview using AI.</p>
          </div>
          {[
            { title: 'Product', links: ['Features', 'How It Works', 'Pricing', 'Roadmap'] },
            { title: 'Students', links: ['Dashboard', 'Resume Check', 'Mock Interview', 'Reports'] },
            { title: 'Company', links: ['About', 'Blog', 'Careers', 'Contact'] },
          ].map(col => (
            <div key={col.title}>
              <div style={{ fontFamily: "'Syne', sans-serif", fontWeight: 700, fontSize: 14, color: T.text, marginBottom: 16 }}>{col.title}</div>
              {col.links.map(l => (
                <div key={l} style={{ fontSize: 14, color: T.muted, marginBottom: 10, cursor: 'pointer' }}
                  onMouseEnter={e => e.target.style.color = T.blue}
                  onMouseLeave={e => e.target.style.color = T.muted}>{l}</div>
              ))}
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: `1px solid ${T.cardBorder}`, paddingTop: 24, flexWrap: 'wrap', gap: 12 }}>
          <span style={{ fontSize: 13, color: T.faint }}>© 2025 InterviewAI. Built for students, by students.</span>
          <div style={{ display: 'flex', gap: 24 }}>
            {['Privacy Policy', 'Terms of Service', 'Contact'].map(l => (
              <span key={l} style={{ fontSize: 13, color: T.faint, cursor: 'pointer' }}
                onMouseEnter={e => e.target.style.color = T.muted}
                onMouseLeave={e => e.target.style.color = T.faint}>{l}</span>
            ))}
          </div>
        </div>
      </footer>
    </div>
  )
}
