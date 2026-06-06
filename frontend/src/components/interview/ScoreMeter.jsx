import { useState, useEffect, useRef } from 'react'
import { T } from '../../utils/theme'

/**
 * ScoreMeter — animated score gauge for live interview display.
 *
 * Props:
 *  score       : number | null   (0–100)
 *  label       : string
 *  size        : 'sm' | 'md' | 'lg'
 *  showLabel   : boolean
 *  animate     : boolean
 */
export function ScoreMeter({ score, label = 'Score', size = 'md', showLabel = true, animate = true }) {
  const [displayed, setDisplayed] = useState(score || 0)
  const prevScore = useRef(score)

  // Animate score changes
  useEffect(() => {
    if (score == null) return
    if (!animate) { setDisplayed(score); return }

    const from = prevScore.current || 0
    const to   = score
    const diff = to - from
    if (diff === 0) return

    let frame = 0
    const frames = 20
    const step   = diff / frames
    const timer = setInterval(() => {
      frame++
      setDisplayed(prev => {
        const next = prev + step
        if (frame >= frames) { clearInterval(timer); return to }
        return Math.round(next)
      })
    }, 25)
    prevScore.current = score
    return () => clearInterval(timer)
  }, [score, animate])

  const safeScore = Math.min(100, Math.max(0, displayed || 0))

  const color = safeScore >= 85 ? T.green
    : safeScore >= 65 ? T.yellow
    : safeScore > 0   ? T.red
    : T.faint

  const sizes = {
    sm: { ring: 54,  stroke: 5,  fontSize: 14, labelSize: 9  },
    md: { ring: 72,  stroke: 6,  fontSize: 18, labelSize: 10 },
    lg: { ring: 100, stroke: 8,  fontSize: 26, labelSize: 11 },
  }

  const { ring, stroke, fontSize, labelSize } = sizes[size] || sizes.md
  const radius = (ring - stroke * 2) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (safeScore / 100) * circumference

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
    }}>
      <div style={{ position: 'relative', width: ring, height: ring }}>
        <svg
          width={ring} height={ring}
          style={{ transform: 'rotate(-90deg)' }}
        >
          {/* Background ring */}
          <circle
            cx={ring / 2} cy={ring / 2} r={radius}
            fill="none" stroke={T.faint} strokeWidth={stroke}
          />
          {/* Score arc */}
          <circle
            cx={ring / 2} cy={ring / 2} r={radius}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            style={{
              transition: animate ? 'stroke-dashoffset .4s ease, stroke .4s ease' : 'none',
            }}
          />
        </svg>

        {/* Score text */}
        <div style={{
          position: 'absolute', top: '50%', left: '50%',
          transform: 'translate(-50%,-50%)',
          textAlign: 'center',
        }}>
          {score == null ? (
            <span style={{ fontSize: fontSize * 0.5, color: T.faint }}>—</span>
          ) : (
            <span style={{
              fontFamily: "'Syne', sans-serif",
              fontWeight: 800,
              fontSize,
              color,
              lineHeight: 1,
              display: 'block',
            }}>
              {safeScore}
            </span>
          )}
        </div>
      </div>

      {showLabel && (
        <span style={{ fontSize: labelSize, color: T.muted, fontWeight: 600, textAlign: 'center' }}>
          {label}
        </span>
      )}
    </div>
  )
}

/**
 * ScoreBar — horizontal animated score bar with color tiers.
 *
 * Props:
 *  score       : number
 *  label       : string
 *  height      : number (px)
 *  showPct     : boolean
 */
export function ScoreBar({ score, label, height = 8, showPct = true }) {
  const safeScore = Math.min(100, Math.max(0, score || 0))
  const color = safeScore >= 85 ? T.green
    : safeScore >= 65 ? T.yellow
    : T.red

  return (
    <div>
      {(label || showPct) && (
        <div style={{
          display: 'flex', justifyContent: 'space-between',
          alignItems: 'center', marginBottom: 5,
        }}>
          {label && <span style={{ fontSize: 12, color: T.muted }}>{label}</span>}
          {showPct && (
            <span style={{ fontSize: 12, fontWeight: 700, color }}>{safeScore}%</span>
          )}
        </div>
      )}
      <div style={{
        height, background: 'rgba(255,255,255,.06)',
        borderRadius: height / 2, overflow: 'hidden',
      }}>
        <div style={{
          height: '100%', width: `${safeScore}%`,
          background: color, borderRadius: height / 2,
          transition: 'width .6s ease',
        }} />
      </div>
    </div>
  )
}

/**
 * LiveScorePanel — compact panel showing all live interview scores.
 *
 * Props:
 *  currentScore : number
 *  avgScore     : number
 *  totalFillers : number
 *  qIndex       : number
 *  totalQs      : number
 */
export function LiveScorePanel({ currentScore, avgScore, totalFillers, qIndex = 0, totalQs = 5 }) {
  return (
    <div style={{
      background: T.card,
      border: `1px solid ${T.cardBorder}`,
      borderRadius: 12,
      padding: '14px 16px',
    }}>
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)',
        gap: 12, marginBottom: 12,
      }}>
        <ScoreMeter score={currentScore} label="Current" size="sm" />
        <ScoreMeter score={avgScore}     label="Average" size="sm" />
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
          <div style={{
            fontFamily: "'Syne', sans-serif", fontWeight: 800,
            fontSize: 18,
            color: totalFillers > 7 ? T.red : totalFillers > 3 ? T.yellow : T.green,
          }}>
            {totalFillers}
          </div>
          <span style={{ fontSize: 9, color: T.muted, fontWeight: 600 }}>Fillers</span>
        </div>
      </div>

      {/* Progress */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
          <span style={{ fontSize: 10, color: T.faint }}>Questions</span>
          <span style={{ fontSize: 10, color: T.faint }}>{qIndex + 1} / {totalQs}</span>
        </div>
        <div style={{ height: 4, background: 'rgba(255,255,255,.06)', borderRadius: 2, overflow: 'hidden' }}>
          <div style={{
            height: '100%',
            width: `${((qIndex + 1) / totalQs) * 100}%`,
            background: `linear-gradient(90deg, ${T.blue}, ${T.cyan})`,
            borderRadius: 2, transition: 'width .4s ease',
          }} />
        </div>
      </div>
    </div>
  )
}
