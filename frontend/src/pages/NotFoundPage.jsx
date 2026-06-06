import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { T, G, GLOBAL_CSS } from '../utils/theme'

export default function NotFoundPage() {
  const navigate = useNavigate()
  const { isAuthenticated, isAdmin } = useAuthStore()

  const handleHome = () => {
    if (!isAuthenticated()) { navigate('/'); return }
    navigate(isAdmin() ? '/admin' : '/dashboard')
  }

  return (
    <div style={{
      minHeight: '100vh', background: T.bg,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: "'DM Sans', sans-serif", color: T.text,
      textAlign: 'center', padding: 24, position: 'relative', overflow: 'hidden',
    }}>
      <style>{GLOBAL_CSS}</style>

      {/* Background glows */}
      <div style={{ position: 'fixed', top: '20%', left: '50%', transform: 'translateX(-50%)', width: 500, height: 400, background: `radial-gradient(ellipse, ${T.blue}0c 0%, transparent 70%)`, pointerEvents: 'none' }} />
      <div style={{ position: 'fixed', inset: 0, backgroundImage: `linear-gradient(${T.blue}05 1px, transparent 1px), linear-gradient(90deg, ${T.blue}05 1px, transparent 1px)`, backgroundSize: '60px 60px', pointerEvents: 'none' }} />

      <div style={{ position: 'relative', zIndex: 1, maxWidth: 480 }}>
        {/* Large 404 */}
        <div style={{
          fontFamily: "'Syne', sans-serif", fontWeight: 800,
          fontSize: 'clamp(96px, 20vw, 160px)',
          background: G, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          lineHeight: 1, marginBottom: 8, letterSpacing: '-4px',
          animation: 'float 4s ease-in-out infinite',
        }}>
          404
        </div>

        {/* Icon */}
        <div style={{ fontSize: 52, marginBottom: 20 }}>🔍</div>

        <h1 style={{
          fontFamily: "'Syne', sans-serif", fontWeight: 800,
          fontSize: 28, color: T.text, marginBottom: 12, letterSpacing: '-0.5px',
        }}>
          Page Not Found
        </h1>

        <p style={{
          fontSize: 15, color: T.muted, lineHeight: 1.7,
          marginBottom: 36, maxWidth: 360, margin: '0 auto 36px',
        }}>
          The page you're looking for doesn't exist or has been moved.
          Let's get you back on track.
        </p>

        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          {/* Primary action */}
          <button
            onClick={handleHome}
            style={{
              background: G, border: 'none', color: '#fff',
              padding: '12px 28px', borderRadius: 10,
              fontSize: 14, fontWeight: 700, cursor: 'pointer',
              boxShadow: `0 4px 20px ${T.blue}33`,
            }}
          >
            {isAuthenticated() ? '← Go to Dashboard' : '← Back to Home'}
          </button>

          {/* Secondary */}
          <button
            onClick={() => navigate(-1)}
            style={{
              background: 'rgba(255,255,255,.04)',
              border: `1px solid ${T.cardBorder}`,
              color: T.muted, padding: '12px 28px',
              borderRadius: 10, fontSize: 14, cursor: 'pointer', fontWeight: 500,
            }}
          >
            Go Back
          </button>
        </div>

        {/* Quick links */}
        <div style={{ marginTop: 40 }}>
          <p style={{ fontSize: 12, color: T.faint, marginBottom: 14 }}>Quick links</p>
          <div style={{ display: 'flex', gap: 20, justifyContent: 'center', flexWrap: 'wrap' }}>
            {[
              ['/login',    'Log In'],
              ['/register', 'Sign Up'],
              ['/',         'Home'],
            ].map(([path, label]) => (
              <button
                key={path}
                onClick={() => navigate(path)}
                style={{
                  background: 'none', border: 'none',
                  color: T.blue, fontSize: 13, cursor: 'pointer',
                  fontWeight: 500, textDecoration: 'underline',
                  textUnderlineOffset: 3,
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
