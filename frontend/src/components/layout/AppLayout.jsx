import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import { T, G } from '../../utils/theme'

export function AppLayout({ children }) {
  const { user, logout, isAdmin } = useAuthStore()
  const navigate = useNavigate()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(false)

  const studentTabs = [
    { id: '/dashboard',  icon: '📊', label: 'Dashboard'        },
    { id: '/profile',    icon: '👤', label: 'My Profile'       },
    { id: '/resume',     icon: '📄', label: 'Resume & ATS'     },
    { id: '/interview',  icon: '🎙️', label: 'Start Interview'  },
    { id: '/history',    icon: '📋', label: 'History'          },
    { id: '/settings',   icon: '⚙️',  label: 'Settings'        },
  ]
  const adminTabs = [
    { id: '/admin',           icon: '📊', label: 'Dashboard'    },
    { id: '/admin/students',  icon: '🎓', label: 'Students'     },
    { id: '/admin/live',      icon: '🔴', label: 'Live'         },
    { id: '/admin/roles',     icon: '💼', label: 'Job Roles'    },
    { id: '/admin/settings',  icon: '⚙️',  label: 'Settings'   },
  ]
  const tabs = isAdmin() ? adminTabs : studentTabs

  const handleLogout = () => { logout(); navigate('/login') }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: T.bg }}>
      {/* Sidebar */}
      <aside style={{
        width: collapsed ? 64 : 230, background: T.card, borderRight: `1px solid ${T.cardBorder}`,
        display: 'flex', flexDirection: 'column', padding: '20px 12px',
        position: 'sticky', top: 0, height: '100vh', zIndex: 10,
        transition: 'width .3s ease', overflow: 'hidden',
      }}>
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 24, paddingLeft: 4, cursor: 'pointer' }}
          onClick={() => setCollapsed(c => !c)}>
          <span style={{ fontSize: 22, flexShrink: 0 }}>⚡</span>
          {!collapsed && (
            <div>
              <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 15, background: `linear-gradient(135deg,${T.blue},${T.cyan})`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                InterviewAI
              </div>
              <div style={{ fontSize: 10, color: T.muted }}>{isAdmin() ? 'Admin Console' : 'Student Portal'}</div>
            </div>
          )}
        </div>

        {/* User card */}
        {!collapsed && (
          <div style={{ background: `${T.blue}0a`, border: `1px solid ${T.blue}22`, borderRadius: 11, padding: '10px 12px', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 34, height: 34, borderRadius: '50%', background: G, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700, color: '#fff', flexShrink: 0 }}>
              {user?.first_name?.[0]}{user?.last_name?.[0]}
            </div>
            <div style={{ overflow: 'hidden' }}>
              <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 12, color: T.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.first_name} {user?.last_name}
              </div>
              <div style={{ fontSize: 10, color: T.muted }}>{user?.role}</div>
            </div>
          </div>
        )}

        {/* Nav */}
        <nav style={{ display: 'flex', flexDirection: 'column', gap: 3, flex: 1 }}>
          {tabs.map(t => {
            const active = location.pathname === t.id || (t.id !== '/admin' && location.pathname.startsWith(t.id))
            return (
              <button key={t.id} onClick={() => navigate(t.id)} style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: collapsed ? '10px 0' : '10px 12px',
                justifyContent: collapsed ? 'center' : 'flex-start',
                borderRadius: 9, border: `1px solid ${active ? T.blue + '33' : 'transparent'}`,
                background: active ? `${T.blue}12` : 'transparent',
                color: active ? T.blue : T.muted,
                fontSize: 13, fontWeight: 500, cursor: 'pointer',
                transition: 'all .2s', textAlign: 'left',
              }}>
                <span style={{ fontSize: 16, flexShrink: 0 }}>{t.icon}</span>
                {!collapsed && t.label}
              </button>
            )
          })}
        </nav>

        {/* Start interview CTA for students */}
        {!isAdmin() && !collapsed && (
          <button onClick={() => navigate('/interview')} style={{
            margin: '10px 0 6px', padding: '11px 0', borderRadius: 10, border: 'none',
            background: G, color: '#fff', fontSize: 13, fontWeight: 700, cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            boxShadow: `0 4px 20px ${T.blue}33`,
          }}>
            🎙️ Start Interview
          </button>
        )}

        {/* Logout */}
        <button onClick={handleLogout} style={{
          display: 'flex', alignItems: 'center', gap: 8,
          padding: collapsed ? '9px 0' : '9px 12px',
          justifyContent: collapsed ? 'center' : 'flex-start',
          borderRadius: 9, border: `1px solid ${T.cardBorder}`,
          background: 'transparent', color: T.muted, fontSize: 12,
          cursor: 'pointer', marginTop: 6,
        }}>
          <span>🚪</span>
          {!collapsed && 'Logout'}
        </button>
      </aside>

      {/* Main content */}
      <main style={{ flex: 1, overflowY: 'auto', minWidth: 0 }}>
        {children}
      </main>
    </div>
  )
}

// ─── Page header component ────────────────────────────────────────────────────
export function PageHeader({ title, subtitle, action }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 26 }}>
      <div>
        <h1 style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 26, color: T.text, letterSpacing: '-.5px' }}>{title}</h1>
        {subtitle && <p style={{ fontSize: 13, color: T.muted, marginTop: 3 }}>{subtitle}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  )
}
