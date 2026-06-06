import { useState, useEffect, useRef } from 'react'
import { T } from '../../utils/theme'

/**
 * FillerAlert — animated toast that pops up each time a filler word is detected.
 *
 * Props:
 *  word        : string | null  — the filler word detected (null = hidden)
 *  count       : number         — how many times this word has appeared
 *  position    : 'top' | 'bottom-left'
 */
export function FillerAlert({ word, count = 1, position = 'top' }) {
  const [visible, setVisible] = useState(false)
  const [current, setCurrent] = useState(null)
  const timerRef = useRef(null)

  useEffect(() => {
    if (!word) return
    // Clear any existing timer
    if (timerRef.current) clearTimeout(timerRef.current)
    setCurrent({ word, count })
    setVisible(true)
    timerRef.current = setTimeout(() => setVisible(false), 1800)
    return () => { if (timerRef.current) clearTimeout(timerRef.current) }
  }, [word, count])

  const posStyle = position === 'top'
    ? { top: 80, left: '50%', transform: 'translateX(-50%)' }
    : { bottom: 100, left: 24 }

  return (
    <div
      style={{
        position: 'fixed',
        ...posStyle,
        zIndex: 500,
        background: `${T.red}18`,
        border: `1px solid ${T.red}55`,
        borderRadius: 30,
        padding: '9px 22px',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        backdropFilter: 'blur(12px)',
        boxShadow: `0 4px 24px ${T.red}22`,
        transition: 'opacity .25s ease, transform .25s ease',
        opacity: visible ? 1 : 0,
        transform: position === 'top'
          ? `translateX(-50%) translateY(${visible ? 0 : -10}px)`
          : `translateY(${visible ? 0 : 10}px)`,
        pointerEvents: 'none',
      }}
    >
      {/* Warning icon pulse */}
      <div style={{
        width: 8, height: 8, borderRadius: '50%',
        background: T.red,
        animation: visible ? 'pulse 1s infinite' : 'none',
        flexShrink: 0,
      }} />

      <span style={{ fontSize: 13, color: T.red, fontWeight: 600 }}>
        Filler detected:{' '}
        <strong style={{ fontFamily: "'JetBrains Mono', monospace", fontStyle: 'italic' }}>
          "{current?.word}"
        </strong>
      </span>

      {current?.count > 1 && (
        <span style={{
          background: `${T.red}25`,
          border: `1px solid ${T.red}44`,
          borderRadius: 20,
          padding: '1px 9px',
          fontSize: 11,
          fontWeight: 700,
          color: T.red,
        }}>
          ×{current.count}
        </span>
      )}
    </div>
  )
}

/**
 * FillerCounter — persistent sidebar counter showing all detected fillers.
 *
 * Props:
 *  fillerCounts : { word: count }
 *  total        : number
 *  compact      : boolean
 */
export function FillerCounter({ fillerCounts = {}, total = 0, compact = false }) {
  const entries = Object.entries(fillerCounts).sort((a, b) => b[1] - a[1])

  const severity = total === 0 ? 'none'
    : total <= 3 ? 'low'
    : total <= 7 ? 'medium'
    : 'high'

  const sevColor = {
    none: T.green, low: T.green, medium: T.yellow, high: T.red
  }[severity]

  if (compact) {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8,
        background: total > 0 ? `${sevColor}12` : 'rgba(255,255,255,.03)',
        border: `1px solid ${total > 0 ? sevColor + '33' : T.cardBorder}`,
        borderRadius: 8, padding: '6px 12px',
        transition: 'all .3s',
      }}>
        <span style={{ fontSize: 14 }}>💬</span>
        <span style={{ fontSize: 12, color: T.muted }}>Fillers:</span>
        <span style={{
          fontFamily: "'Syne', sans-serif", fontWeight: 800,
          fontSize: 16, color: sevColor,
        }}>{total}</span>
      </div>
    )
  }

  return (
    <div>
      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        marginBottom: 10,
      }}>
        <span style={{ fontSize: 11, color: T.muted, textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700 }}>
          Filler Words
        </span>
        <span style={{
          fontFamily: "'Syne', sans-serif", fontWeight: 800,
          fontSize: 18, color: sevColor,
        }}>{total}</span>
      </div>

      {/* Severity badge */}
      {total > 0 && (
        <div style={{
          background: `${sevColor}12`, border: `1px solid ${sevColor}33`,
          borderRadius: 6, padding: '3px 10px',
          fontSize: 10, fontWeight: 700, color: sevColor,
          marginBottom: 10, textAlign: 'center', letterSpacing: .5,
        }}>
          {severity.toUpperCase()} USAGE
        </div>
      )}

      {/* Word list */}
      {entries.length === 0 ? (
        <div style={{ fontSize: 11, color: T.faint, textAlign: 'center', padding: '8px 0' }}>
          None detected ✅
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          {entries.map(([word, count]) => {
            const pct = Math.min((count / Math.max(total, 1)) * 100, 100)
            const wColor = count > 4 ? T.red : count > 2 ? T.yellow : T.muted
            return (
              <div key={word}>
                <div style={{
                  display: 'flex', justifyContent: 'space-between',
                  alignItems: 'center', marginBottom: 3,
                }}>
                  <span style={{ fontSize: 11, color: T.muted, fontStyle: 'italic' }}>
                    "{word}"
                  </span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: wColor }}>
                    ×{count}
                  </span>
                </div>
                <div style={{ height: 3, background: 'rgba(255,255,255,.06)', borderRadius: 2, overflow: 'hidden' }}>
                  <div style={{
                    height: '100%', width: `${pct}%`,
                    background: wColor, borderRadius: 2,
                    transition: 'width .4s ease',
                  }} />
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Tip */}
      {total > 5 && (
        <div style={{
          marginTop: 12, padding: '8px 10px',
          background: `${T.red}08`, border: `1px solid ${T.red}22`,
          borderRadius: 7, fontSize: 10, color: T.muted, lineHeight: 1.5,
        }}>
          💡 Try pausing instead of using filler words
        </div>
      )}
    </div>
  )
}
