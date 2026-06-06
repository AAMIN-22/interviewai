import { useEffect } from 'react'
import { T, GLOBAL_CSS } from '../../utils/theme'

/**
 * Modal — accessible, animated overlay modal.
 *
 * Props:
 *  open        : boolean
 *  onClose     : () => void
 *  title       : string
 *  children    : ReactNode
 *  width       : number (default 500)
 *  hideClose   : boolean
 *  footer      : ReactNode
 */
export function Modal({ open, onClose, title, children, width = 500, hideClose = false, footer }) {
  // Close on Escape key
  useEffect(() => {
    if (!open) return
    const handler = (e) => { if (e.key === 'Escape') onClose?.() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [open, onClose])

  // Lock body scroll
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => { document.body.style.overflow = '' }
  }, [open])

  if (!open) return null

  return (
    <>
      <style>{`
        @keyframes modalIn  { from { opacity:0; transform:scale(.96) translateY(8px); } to { opacity:1; transform:scale(1) translateY(0); } }
        @keyframes overlayIn{ from { opacity:0; } to { opacity:1; } }
      `}</style>

      {/* Overlay */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,.75)',
          backdropFilter: 'blur(4px)', zIndex: 1000,
          animation: 'overlayIn .2s ease',
        }}
      />

      {/* Modal panel */}
      <div
        onClick={e => e.stopPropagation()}
        style={{
          position: 'fixed', top: '50%', left: '50%',
          transform: 'translate(-50%,-50%)',
          width: '100%', maxWidth: width,
          background: '#141414',
          border: `1px solid ${T.cardBorder}`,
          borderRadius: 18,
          zIndex: 1001,
          animation: 'modalIn .25s ease',
          maxHeight: '90vh',
          display: 'flex', flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        {(title || !hideClose) && (
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '18px 24px',
            borderBottom: `1px solid ${T.cardBorder}`,
            flexShrink: 0,
          }}>
            {title && (
              <h2 style={{
                fontFamily: "'Syne', sans-serif", fontWeight: 800,
                fontSize: 18, color: T.text, margin: 0,
              }}>
                {title}
              </h2>
            )}
            {!hideClose && (
              <button
                onClick={onClose}
                style={{
                  background: 'rgba(255,255,255,.06)',
                  border: 'none', color: T.muted,
                  width: 30, height: 30, borderRadius: '50%',
                  cursor: 'pointer', fontSize: 14,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  marginLeft: 'auto',
                  transition: 'background .2s',
                }}
                onMouseEnter={e => e.target.style.background = 'rgba(255,255,255,.1)'}
                onMouseLeave={e => e.target.style.background = 'rgba(255,255,255,.06)'}
              >
                ✕
              </button>
            )}
          </div>
        )}

        {/* Body */}
        <div style={{ padding: '20px 24px', overflowY: 'auto', flex: 1 }}>
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div style={{
            padding: '16px 24px',
            borderTop: `1px solid ${T.cardBorder}`,
            display: 'flex', gap: 10, justifyContent: 'flex-end',
            flexShrink: 0,
            background: 'rgba(255,255,255,.02)',
          }}>
            {footer}
          </div>
        )}
      </div>
    </>
  )
}

/**
 * ConfirmModal — quick confirmation dialog.
 *
 * Props:
 *  open, onClose, onConfirm, title, message,
 *  confirmLabel, confirmVariant ('danger'|'primary')
 */
export function ConfirmModal({
  open, onClose, onConfirm,
  title = 'Are you sure?',
  message = 'This action cannot be undone.',
  confirmLabel = 'Confirm',
  confirmVariant = 'danger',
}) {
  const colors = {
    danger:  { bg: `${T.red}12`,    border: `${T.red}33`,    text: T.red },
    primary: { bg: `${T.blue}12`,   border: `${T.blue}33`,   text: T.blue },
    warn:    { bg: `${T.yellow}12`, border: `${T.yellow}33`, text: T.yellow },
  }
  const c = colors[confirmVariant] || colors.primary

  return (
    <Modal
      open={open}
      onClose={onClose}
      width={400}
      footer={
        <>
          <button
            onClick={onClose}
            style={{
              background: 'transparent', border: `1px solid ${T.cardBorder}`,
              color: T.muted, padding: '9px 20px', borderRadius: 8,
              fontSize: 13, cursor: 'pointer', fontWeight: 500,
            }}
          >
            Cancel
          </button>
          <button
            onClick={() => { onConfirm?.(); onClose?.() }}
            style={{
              background: c.bg, border: `1px solid ${c.border}`,
              color: c.text, padding: '9px 20px', borderRadius: 8,
              fontSize: 13, cursor: 'pointer', fontWeight: 700,
            }}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <div style={{ textAlign: 'center', padding: '8px 0' }}>
        <div style={{ fontSize: 40, marginBottom: 14 }}>
          {confirmVariant === 'danger' ? '⚠️' : confirmVariant === 'warn' ? '🤔' : '✅'}
        </div>
        <h3 style={{
          fontFamily: "'Syne', sans-serif", fontWeight: 800,
          fontSize: 18, color: T.text, marginBottom: 10,
        }}>
          {title}
        </h3>
        <p style={{ fontSize: 14, color: T.muted, lineHeight: 1.65 }}>{message}</p>
      </div>
    </Modal>
  )
}
