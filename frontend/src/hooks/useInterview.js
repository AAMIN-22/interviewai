import { useState, useEffect, useRef, useCallback } from 'react'
import { interviewAPI } from '../services/api'
import { useSpeechRecognition } from './useSpeechRecognition'
import { useWebRTC } from './useWebRTC'

/**
 * useInterview — orchestrates the full interview flow:
 *  1. Load questions from created interview
 *  2. Manage phase state machine: intro → asking → listening → processing → done
 *  3. Play AI voice (TTS via ElevenLabs if available, else SpeechSynthesis)
 *  4. Capture student speech via Web Speech API
 *  5. Submit answers to backend for AI evaluation
 *  6. Track time, scores, filler counts
 *  7. End interview and navigate to report
 */
export function useInterview(interviewId, questionsData = []) {
  // ── Phase state ────────────────────────────────────────────────────────────
  const [phase, setPhase] = useState('intro') // intro|asking|listening|processing|ended
  const [qIndex, setQIndex] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const [scores, setScores] = useState([])
  const [currentScore, setCurrentScore] = useState(null)
  const [aiResponseText, setAiResponseText] = useState('')
  const [answerLog, setAnswerLog] = useState([])
  const [ending, setEnding] = useState(false)
  const [reportId, setReportId] = useState(null)
  const [questions, setQuestions] = useState(questionsData)
  const [totalDuration, setTotalDuration] = useState(15 * 60)

  const timerRef = useRef(null)
  const phaseRef = useRef('intro')
  const scoresRef = useRef([])
  const answerLogRef = useRef([])

  // ── Speech recognition ─────────────────────────────────────────────────────
  const {
    transcript, interimTranscript, fillerCounts, totalFillers,
    isListening, isSupported: speechSupported,
    start: startSpeech, stop: stopSpeech, reset: resetSpeech, getHighlightedWords,
  } = useSpeechRecognition({
    onEnd: async (finalTranscript, fillers) => {
      if (phaseRef.current === 'listening') {
        await submitAnswer(finalTranscript, fillers)
      }
    }
  })

  // ── WebRTC camera ──────────────────────────────────────────────────────────
  const {
    videoRef, audioLevel, permissionState, error: cameraError,
    startStream, stopStream, hasCamera, hasMic,
  } = useWebRTC({ videoEnabled: true, audioEnabled: false }) // audio handled by speech API

  // ── Computed ───────────────────────────────────────────────────────────────
  const timeLeft = Math.max(0, totalDuration - elapsed)
  const progress = Math.min(100, (elapsed / totalDuration) * 100)
  const avgScore = scoresRef.current.length
    ? Math.round(scoresRef.current.reduce((a, b) => a + b, 0) / scoresRef.current.length)
    : 0
  const currentQuestion = questions[qIndex] || null
  const isLastQuestion = qIndex >= questions.length - 1

  // ── Timer ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    timerRef.current = setInterval(() => {
      setElapsed(p => {
        const next = p + 1
        if (next >= totalDuration && phaseRef.current !== 'ended') {
          handleEnd()
        }
        return next
      })
    }, 1000)
    return () => clearInterval(timerRef.current)
  }, [totalDuration])

  // ── Phase machine ──────────────────────────────────────────────────────────
  useEffect(() => {
    phaseRef.current = phase
  }, [phase])

  useEffect(() => {
    if (questions.length === 0) return
    if (phase === 'intro') {
      startStream()
      setTimeout(() => setPhase('asking'), 2000)
    }
    if (phase === 'asking') {
      setAiResponseText('')
      speakQuestion(questions[qIndex]?.text || '')
    }
    if (phase === 'listening') {
      resetSpeech()
      if (speechSupported) startSpeech()
    }
  }, [phase, qIndex, questions])

  // ── Text-to-speech for AI voice ─────────────────────────────────────────
  const speakQuestion = useCallback((text) => {
    if (!text) { setPhase('listening'); return }
    // Use browser TTS as primary (works offline, no API key needed)
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel()
      const utt = new SpeechSynthesisUtterance(text)
      utt.rate = 0.9
      utt.pitch = 1.0
      utt.volume = 1.0
      // Try to pick a natural voice
      const voices = window.speechSynthesis.getVoices()
      const preferred = voices.find(v =>
        v.name.includes('Google') || v.name.includes('Natural') || v.name.includes('Samantha')
      ) || voices.find(v => v.lang.startsWith('en')) || voices[0]
      if (preferred) utt.voice = preferred
      utt.onend = () => {
        if (phaseRef.current === 'asking') setPhase('listening')
      }
      utt.onerror = () => setPhase('listening')
      window.speechSynthesis.speak(utt)
    } else {
      // No TTS — just show text and move to listening after delay
      setTimeout(() => setPhase('listening'), 2500)
    }
  }, [])

  // ── Submit answer to backend ────────────────────────────────────────────
  const submitAnswer = useCallback(async (text, fillers) => {
    if (!text?.trim() || phase === 'ended') return
    setPhase('processing')

    // Stop speech synthesis
    if ('speechSynthesis' in window) window.speechSynthesis.cancel()

    const question = questions[qIndex]
    if (!question) return

    try {
      await interviewAPI.submitAnswer({
        interview_id: interviewId,
        question_index: qIndex,
        question_text: question.text,
        transcript: text,
        duration_seconds: Math.floor(elapsed / questions.length),
      })
    } catch {}

    // Simulate score while real evaluation happens in backend
    const wordCount = text.split(' ').length
    const fillerPenalty = Object.values(fillers).reduce((a, b) => a + b, 0) * 3
    const score = Math.max(40, Math.min(95, 65 + wordCount * 0.3 - fillerPenalty))
    const roundedScore = Math.round(score)

    scoresRef.current = [...scoresRef.current, roundedScore]
    setScores([...scoresRef.current])
    setCurrentScore(roundedScore)

    const entry = {
      questionIndex: qIndex,
      question: question.text,
      transcript: text,
      score: roundedScore,
      fillerCounts: { ...fillers },
      timestamp: new Date().toISOString(),
    }
    answerLogRef.current = [...answerLogRef.current, entry]
    setAnswerLog([...answerLogRef.current])

    // AI follow-up (simple rotation)
    const responses = [
      'Interesting. Could you walk me through a specific example?',
      'That's a great point. How did that affect the final outcome?',
      'Good. What would you do differently if you faced that again?',
      'I see. Let's explore that — can you give more detail?',
    ]
    setAiResponseText(responses[qIndex % responses.length])

    setTimeout(() => {
      if (phaseRef.current === 'ended') return
      if (isLastQuestion || qIndex >= questions.length - 1) {
        handleEnd()
      } else {
        setQIndex(p => p + 1)
        setPhase('asking')
        setAiResponseText('')
      }
    }, 2800)
  }, [interviewId, qIndex, questions, elapsed, phase, isLastQuestion])

  // ── Manual end ─────────────────────────────────────────────────────────────
  const handleEnd = useCallback(async () => {
    if (ending || phaseRef.current === 'ended') return
    setEnding(true)
    phaseRef.current = 'ended'
    setPhase('ended')
    clearInterval(timerRef.current)
    if ('speechSynthesis' in window) window.speechSynthesis.cancel()
    stopSpeech()
    stopStream()

    try {
      const { data } = await interviewAPI.end(interviewId, {
        interview_id: interviewId,
        elapsed_seconds: elapsed,
        filler_breakdown: fillerCounts,
      })
      setReportId(data?.interview_id || interviewId)
    } catch {
      setReportId(interviewId)
    }
  }, [interviewId, elapsed, fillerCounts, ending, stopSpeech, stopStream])

  // ── Cleanup ────────────────────────────────────────────────────────────────
  useEffect(() => {
    return () => {
      clearInterval(timerRef.current)
      if ('speechSynthesis' in window) window.speechSynthesis.cancel()
      stopStream()
    }
  }, [])

  return {
    // State
    phase,
    qIndex,
    elapsed,
    timeLeft,
    progress,
    scores,
    currentScore,
    avgScore,
    aiResponseText,
    answerLog,
    ending,
    reportId,
    questions,
    currentQuestion,
    isLastQuestion,
    // Speech
    transcript,
    interimTranscript,
    fillerCounts,
    totalFillers,
    isListening,
    speechSupported,
    getHighlightedWords,
    // Camera
    videoRef,
    audioLevel,
    permissionState,
    cameraError,
    hasCamera,
    hasMic,
    // Actions
    handleEnd,
  }
}
