import { useEffect } from 'react'
import { T } from '../../utils/theme'
import { WaveBar, Spinner } from '../ui'

/**
 * CameraFeed — renders the student's live camera video + status overlay.
 * Props:
 *  - videoRef        : ref to attach to <video>
 *  - permissionState : 'idle'|'requesting'|'granted'|'denied'
 *  - isListening     : boolean (shows REC indicator)
 *  - audioLevel      : 0-100 for the audio meter bar
 *  - hasCamera       : boolean
 *  - error           : string|null
 *  - size            : 'sm'|'md'|'lg'
 */
export function CameraFeed({
  videoRef,
  permissionState = 'idle',
  isListening = false,
  audioLevel = 0,
  hasCamera = false,
  error = null,
  size = 'md',
}) {
  const dims = { sm: [88, 88, 12], md: [120, 120, 14], lg: [180, 160, 20] }
  const [w, h, br] = dims[size] || dims.md

  return (
    <div style={{ position: 'relative', width: w, height: h, borderRadius: br, overflow: 'hidden', border: `2px solid ${isListening ? T.green : T.cardBorder}`, background: '#0A0A0A', flexShrink: 0, transition: 'border-color .4s' }}>
      {/* Live video */}
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        style={{ width: '100%', height: '100%', objectFit: 'cover', display: hasCamera && permissionState === 'granted' ? 'block' : 'none', transform: 'scaleX(-1)' /* mirror */ }}
      />

      {/* Placeholder when no camera */}
      {(!hasCamera || permissionState !== 'granted') && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, background: 'rgba(26,26,26,.95)' }}>
          {permissionState === 'requesting' ? (
            <><Spinner size={22} /><span style={{ fontSize: 10, color: T.muted }}>Requesting…</span></>
          ) : permissionState === 'denied' || error ? (
            <><span style={{ fontSize: 28 }}>🚫</span><span style={{ fontSize: 9, color: T.red, textAlign: 'center', padding: '0 8px', lineHeight: 1.4 }}>{error || 'Permission denied'}</span></>
          ) : (
            <><span style={{ fontSize: size === 'lg' ? 48 : 30 }}>📷</span><span style={{ fontSize: 9, color: T.faint }}>No camera</span></>
          )}
        </div>
      )}

      {/* REC indicator */}
      {isListening && (
        <div style={{ position: 'absolute', top: 6, right: 6, display: 'flex', alignItems: 'center', gap: 4, background: 'rgba(0,0,0,.65)', borderRadius: 20, padding: '3px 7px' }}>
          <div style={{ width: 7, height: 7, borderRadius: '50%', background: T.red, animation: 'pulse 1.2s infinite' }} />
          <span style={{ fontSize: 9, color: T.red, fontWeight: 700, letterSpacing: .5 }}>REC</span>
        </div>
      )}

      {/* Audio level bar at bottom */}
      {isListening && audioLevel > 0 && (
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 4, background: 'rgba(0,0,0,.4)' }}>
          <div style={{ height: '100%', width: `${audioLevel}%`, background: `linear-gradient(90deg, ${T.green}, ${T.cyan})`, transition: 'width .1s ease', borderRadius: '0 2px 2px 0' }} />
        </div>
      )}
    </div>
  )
}

/**
 * AIAvatarFeed — renders the AI interviewer side with animated states.
 */
export function AIAvatarFeed({ phase = 'idle', size = 'md' }) {
  const dims = { sm: [88, 88, '50%'], md: [120, 120, '50%'], lg: [160, 160, '50%'] }
  const [w, h, br] = dims[size] || dims.md
  const isSpeaking = phase === 'asking'
  const isThinking = phase === 'processing'

  return (
    <div style={{ position: 'relative', width: w, height: h, borderRadius: br, border: `2px solid ${isSpeaking ? T.blue : isThinking ? T.yellow : T.cardBorder}`, background: `${T.blue}08`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'border-color .4s', animation: isSpeaking ? 'glow 2s ease-in-out infinite' : 'none' }}>
      <span style={{ fontSize: size === 'lg' ? 72 : size === 'md' ? 52 : 36, animation: 'float 3s ease-in-out infinite' }}>🤖</span>

      {/* Speaking pulse ring */}
      {isSpeaking && (
        <div style={{ position: 'absolute', inset: -5, borderRadius: '50%', border: `2px solid ${T.blue}`, animation: 'ripple 1.5s ease-out infinite' }} />
      )}

      {/* Thinking dots */}
      {isThinking && (
        <div style={{ position: 'absolute', bottom: -28, display: 'flex', gap: 4 }}>
          {[0, 1, 2].map(i => (
            <div key={i} style={{ width: 7, height: 7, borderRadius: '50%', background: T.yellow, animation: `pulse 1.2s infinite`, animationDelay: `${i * 0.2}s` }} />
          ))}
        </div>
      )}

      {/* Speaking wave */}
      {isSpeaking && (
        <div style={{ position: 'absolute', bottom: -32 }}>
          <WaveBar active color={T.blue} bars={10} />
        </div>
      )}
    </div>
  )
}
