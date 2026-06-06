import { useEffect } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { useInterview } from '../hooks/useInterview'
import { CameraFeed, AIAvatarFeed } from '../components/interview/CameraFeeds'
import { Btn, Chip, WaveBar, ProgressRing, Spinner, scoreColor } from '../components/ui'
import { T, G, GLOBAL_CSS } from '../utils/theme'

const fmt = s => `${String(Math.floor((s || 0) / 60)).padStart(2, '0')}:${String((s || 0) % 60).padStart(2, '0')}`

export function LiveInterviewPageV2() {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()

  // Load questions from router state (set when creating interview)
  const questionsData = location.state?.interview?.questions_data || []
  const durationMin = location.state?.interview?.duration_minutes || 15

  const {
    phase, qIndex, elapsed, timeLeft, progress,
    scores, currentScore, avgScore,
    aiResponseText, answerLog, ending, reportId,
    questions, currentQuestion, isLastQuestion,
    transcript, interimTranscript, fillerCounts, totalFillers,
    isListening, speechSupported, getHighlightedWords,
    videoRef, audioLevel, permissionState, cameraError, hasCamera, hasMic,
    handleEnd,
  } = useInterview(id, questionsData)

  // Navigate to report when interview ends
  useEffect(() => {
    if (phase === 'ended' && reportId) {
      setTimeout(() => navigate(`/report/${reportId}`), 1200)
    }
  }, [phase, reportId, navigate])

  const liveText = transcript + (interimTranscript ? ' ' + interimTranscript : '')
  const highlighted = getHighlightedWords(liveText)

  // Permission request overlay
  if (permissionState === 'idle' || permissionState === 'requesting') {
    return (
      <div style={{ minHeight: '100vh', background: T.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'DM Sans',sans-serif" }}>
        <style>{GLOBAL_CSS}</style>
        <div style={{ textAlign: 'center', background: T.card, border: `1px solid ${T.cardBorder}`, borderRadius: 20, padding: '48px 44px', maxWidth: 440 }}>
          <div style={{ fontSize: 52, marginBottom: 20 }}>📷</div>
          <h2 style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 22, color: T.text, marginBottom: 12 }}>Camera & Microphone Access</h2>
          <p style={{ fontSize: 14, color: T.muted, lineHeight: 1.7, marginBottom: 28 }}>InterviewAI needs access to your camera and microphone to simulate a real face-to-face interview. Please allow access when prompted.</p>
          {permissionState === 'requesting' && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, color: T.blue }}>
              <Spinner size={18} /><span style={{ fontSize: 14 }}>Requesting permission…</span>
            </div>
          )}
        </div>
      </div>
    )
  }

  if (phase === 'ended') {
    return (
      <div style={{ minHeight: '100vh', background: T.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'DM Sans',sans-serif" }}>
        <style>{GLOBAL_CSS}</style>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 60, marginBottom: 16 }}>✅</div>
          <h2 style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 26, color: T.text, marginBottom: 8 }}>Interview Complete!</h2>
          <p style={{ color: T.muted, marginBottom: 20 }}>Generating your full report…</p>
          <Spinner size={32} />
        </div>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: T.bg, fontFamily: "'DM Sans',sans-serif", color: T.text, overflow: 'hidden' }}>
      <style>{GLOBAL_CSS}</style>

      {/* ── Top bar ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 22px', background: 'rgba(26,26,26,.97)', borderBottom: `1px solid ${T.cardBorder}`, flexShrink: 0, zIndex: 10 }}>
        <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 16, background: G, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>⚡ InterviewAI</div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div style={{ fontSize: 11, color: T.muted }}>{currentQuestion?.type || 'Interview'} · Q {qIndex + 1}/{questions.length}</div>
          <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 20, color: timeLeft < 60 ? T.red : T.text, letterSpacing: '-1px' }}>
            {timeLeft < 60 && <span style={{ animation: 'pulse 1s infinite' }}>⚠ </span>}{fmt(timeLeft)}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 16, color: totalFillers > 5 ? T.red : T.yellow }}>{totalFillers}</div>
            <div style={{ fontSize: 9, color: T.faint }}>Fillers</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 16, color: T.blue }}>{avgScore || '—'}{avgScore ? '%' : ''}</div>
            <div style={{ fontSize: 9, color: T.faint }}>Avg</div>
          </div>
          <Btn size="sm" variant="danger" disabled={ending} onClick={handleEnd}>
            {ending ? <Spinner size={12} color={T.red} /> : 'End Interview'}
          </Btn>
        </div>
      </div>

      {/* Progress bar */}
      <div style={{ height: 3, background: 'rgba(255,255,255,.04)', flexShrink: 0 }}>
        <div style={{ height: '100%', width: `${progress}%`, background: `linear-gradient(90deg,${T.blue},${T.cyan})`, transition: 'width 1s linear' }} />
      </div>

      {/* ── Main ── */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>

        {/* Left panel */}
        <div style={{ width: 210, background: T.card, borderRight: `1px solid ${T.cardBorder}`, padding: '16px 14px', overflowY: 'auto', flexShrink: 0 }}>
          <div style={{ fontSize: 10, color: T.muted, textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700, marginBottom: 10 }}>Live Stats</div>
          {[
            ['Score', currentScore != null ? `${currentScore}%` : '—', scoreColor(currentScore || 0)],
            ['Avg', avgScore ? `${avgScore}%` : '—', T.blue],
            ['Fillers', totalFillers, totalFillers > 5 ? T.red : T.yellow],
            ['Elapsed', fmt(elapsed), T.muted],
          ].map(([l, v, c]) => (
            <div key={l} style={{ background: 'rgba(255,255,255,.02)', border: `1px solid ${T.cardBorder}`, borderRadius: 9, padding: '8px 10px', marginBottom: 7, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, color: T.muted }}>{l}</span>
              <span style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 16, color: c }}>{v}</span>
            </div>
          ))}

          {/* Filler words */}
          {Object.keys(fillerCounts).length > 0 && (
            <>
              <div style={{ fontSize: 10, color: T.muted, textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700, margin: '14px 0 8px' }}>Filler Words</div>
              {Object.entries(fillerCounts).sort((a, b) => b[1] - a[1]).map(([w, c]) => (
                <div key={w} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, alignItems: 'center' }}>
                  <span style={{ fontSize: 11, color: T.muted, fontStyle: 'italic' }}>"{w}"</span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: c > 2 ? T.red : T.yellow }}>×{c}</span>
                </div>
              ))}
            </>
          )}

          {/* Score history bars */}
          {scores.length > 0 && (
            <>
              <div style={{ fontSize: 10, color: T.muted, textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700, margin: '14px 0 8px' }}>Score History</div>
              <div style={{ display: 'flex', gap: 3, alignItems: 'flex-end', height: 44 }}>
                {scores.map((sc, i) => (
                  <div key={i} style={{ flex: 1, background: scoreColor(sc), borderRadius: '3px 3px 0 0', height: `${sc * 0.44}px` }} />
                ))}
              </div>
            </>
          )}
        </div>

        {/* Center */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '16px 20px', gap: 12, overflow: 'hidden', minWidth: 0 }}>

          {/* Question card */}
          {currentQuestion && (
            <div style={{ background: T.card, border: `1px solid ${T.blue}44`, borderRadius: 13, padding: '15px 18px', flexShrink: 0 }}>
              <div style={{ display: 'flex', gap: 8, marginBottom: 9, flexWrap: 'wrap' }}>
                <Chip color={T.blue}>Q{qIndex + 1}/{questions.length}</Chip>
                <Chip color={T.cyan}>{currentQuestion.type}</Chip>
                <Chip color={currentQuestion.difficulty === 'hard' ? T.red : currentQuestion.difficulty === 'medium' ? T.yellow : T.green}>
                  {currentQuestion.difficulty}
                </Chip>
              </div>
              <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 16, color: T.text, lineHeight: 1.45 }}>
                {currentQuestion.text}
              </div>
            </div>
          )}

          {/* Face-to-face area */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 20, flex: 1, minHeight: 0, justifyContent: 'center' }}>

            {/* AI side */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, flex: 1, maxWidth: 300 }}>
              <AIAvatarFeed phase={phase} size="lg" />
              <span style={{ fontSize: 10, color: T.faint, textTransform: 'uppercase', letterSpacing: 1, fontWeight: 600 }}>AI Interviewer</span>
              <div style={{ width: '100%', minHeight: 60 }}>
                {phase === 'asking' && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <WaveBar active color={T.blue} bars={12} />
                    <span style={{ fontSize: 12, color: T.blue }}>Speaking…</span>
                  </div>
                )}
                {phase === 'processing' && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Spinner size={14} color={T.yellow} />
                    <span style={{ fontSize: 12, color: T.yellow }}>Evaluating…</span>
                  </div>
                )}
                {aiResponseText && phase === 'asking' && (
                  <div style={{ background: `${T.blue}0a`, border: `1px solid ${T.blue}22`, borderRadius: 10, padding: '9px 13px', fontSize: 12, color: '#C0D8E8', lineHeight: 1.55 }}>
                    "{aiResponseText}"
                  </div>
                )}
                {phase === 'intro' && <span style={{ fontSize: 12, color: T.blue }}>Preparing your interview…</span>}
              </div>
            </div>

            {/* VS */}
            <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 18, color: T.faint, flexShrink: 0 }}>VS</div>

            {/* Student side */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, flex: 1, maxWidth: 300 }}>
              <CameraFeed
                videoRef={videoRef}
                permissionState={permissionState}
                isListening={isListening}
                audioLevel={audioLevel}
                hasCamera={hasCamera}
                error={cameraError}
                size="lg"
              />
              <span style={{ fontSize: 10, color: T.faint, textTransform: 'uppercase', letterSpacing: 1, fontWeight: 600 }}>You</span>

              {/* Live transcript */}
              <div style={{ width: '100%', minHeight: 60 }}>
                {phase === 'listening' && (
                  <>
                    {!speechSupported && (
                      <div style={{ background: `${T.yellow}10`, border: `1px solid ${T.yellow}33`, borderRadius: 8, padding: '6px 12px', fontSize: 11, color: T.yellow, marginBottom: 8 }}>
                        ⚠ Speech API not supported — answers simulated
                      </div>
                    )}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                      <WaveBar active color={T.green} bars={12} />
                      <span style={{ fontSize: 12, color: T.green }}>Listening…</span>
                    </div>
                    {liveText && (
                      <div style={{ background: 'rgba(255,255,255,.03)', border: `1px solid ${T.cardBorder}`, borderRadius: 9, padding: '8px 12px', fontSize: 12, lineHeight: 1.7, maxHeight: 80, overflowY: 'auto' }}>
                        {highlighted.map((item, i) => (
                          <span key={i} style={{ color: item.isFiller ? T.red : T.text, fontWeight: item.isFiller ? 700 : 400, background: item.isFiller ? `${T.red}20` : 'transparent', borderRadius: 3, padding: item.isFiller ? '0 2px' : 0 }}>
                            {item.word}{' '}
                          </span>
                        ))}
                        {interimTranscript && <span style={{ color: T.muted }}>…</span>}
                      </div>
                    )}
                  </>
                )}
                {phase === 'asking' && <span style={{ fontSize: 12, color: T.muted }}>Listen to the question…</span>}
                {phase === 'processing' && <span style={{ fontSize: 12, color: T.yellow }}>Processing your answer…</span>}
              </div>
            </div>
          </div>

          {/* Bottom timer + wave */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0, padding: '4px 0' }}>
            <ProgressRing value={Math.round(progress)} size={48} stroke={4} color={timeLeft < 60 ? T.red : T.blue} label="done" />
            <div style={{ fontSize: 12, color: T.muted, minWidth: 70 }}>{fmt(elapsed)} elapsed</div>
            <div style={{ flex: 1 }}>
              <WaveBar active={isListening} bars={30} color={T.blue} />
            </div>
          </div>
        </div>

        {/* Right panel */}
        <div style={{ width: 200, background: T.card, borderLeft: `1px solid ${T.cardBorder}`, padding: '16px 12px', overflowY: 'auto', flexShrink: 0 }}>
          <div style={{ fontSize: 10, color: T.muted, textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700, marginBottom: 10 }}>Answer Log</div>
          {answerLog.length === 0
            ? <div style={{ fontSize: 11, color: T.faint }}>Answers appear here…</div>
            : answerLog.map((log, i) => (
              <div key={i} style={{ background: 'rgba(255,255,255,.02)', border: `1px solid ${T.cardBorder}`, borderRadius: 8, padding: '9px 10px', marginBottom: 8 }}>
                <div style={{ fontSize: 10, color: T.muted, lineHeight: 1.4, marginBottom: 5 }}>Q{log.questionIndex + 1}: {log.question.substring(0, 45)}…</div>
                <Chip color={scoreColor(log.score)}>{log.score}%</Chip>
              </div>
            ))
          }
          <div style={{ fontSize: 10, color: T.muted, textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700, margin: '14px 0 8px' }}>Live Tips</div>
          {[
            totalFillers > 3 ? '⚠ Reduce filler words' : '✅ Good speech control',
            '💡 Use STAR method',
            '🎯 Be specific with examples',
            '⏱ Take a breath before answering',
          ].map((tip, i) => (
            <div key={i} style={{ fontSize: 10, color: T.muted, padding: '5px 8px', background: 'rgba(255,255,255,.02)', borderRadius: 6, marginBottom: 5, lineHeight: 1.4 }}>{tip}</div>
          ))}
        </div>
      </div>
    </div>
  )
}
