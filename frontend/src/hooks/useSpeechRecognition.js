import { useState, useEffect, useRef, useCallback } from 'react'
import { FILLER_WORDS } from '../utils/theme'

/**
 * useSpeechRecognition — real-time speech-to-text using Web Speech API.
 * Falls back gracefully when not supported (all major browsers support it).
 *
 * Returns:
 *  - transcript         : accumulated full text
 *  - interimTranscript  : partial live text (current phrase)
 *  - fillerCounts       : { word: count } live detection
 *  - totalFillers       : total filler count
 *  - isListening        : boolean
 *  - isSupported        : boolean
 *  - start()            : begin recognition
 *  - stop()             : end recognition
 *  - reset()            : clear all state
 *  - highlightedWords   : array of { word, isFiller } for rendering
 */
export function useSpeechRecognition({ onResult, onEnd } = {}) {
  const recognitionRef = useRef(null)
  const restartTimerRef = useRef(null)
  const fullTranscriptRef = useRef('')
  const fillerCountsRef = useRef({})
  const isListeningRef = useRef(false)

  const [transcript, setTranscript] = useState('')
  const [interimTranscript, setInterimTranscript] = useState('')
  const [fillerCounts, setFillerCounts] = useState({})
  const [totalFillers, setTotalFillers] = useState(0)
  const [isListening, setIsListening] = useState(false)
  const [isSupported] = useState(
    () => 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window
  )

  // ── Detect filler words in a text chunk ────────────────────────────────────
  const detectFillers = useCallback((text) => {
    const lower = text.toLowerCase()
    const newFillers = { ...fillerCountsRef.current }
    let newTotals = Object.values(newFillers).reduce((a, b) => a + b, 0)

    FILLER_WORDS.forEach(fw => {
      const pattern = new RegExp('\\b' + fw.replace(/\s+/g, '\\s+') + '\\b', 'gi')
      const matches = lower.match(pattern) || []
      if (matches.length > 0) {
        const prev = newFillers[fw] || 0
        newFillers[fw] = (newFillers[fw] || 0) + matches.length
        newTotals += matches.length
      }
    })

    fillerCountsRef.current = newFillers
    setFillerCounts({ ...newFillers })
    setTotalFillers(newTotals)
    return newFillers
  }, [])

  // ── Tokenize text for rendering with filler highlights ────────────────────
  const getHighlightedWords = useCallback((text) => {
    if (!text) return []
    return text.split(/\s+/).filter(Boolean).map(word => ({
      word,
      isFiller: FILLER_WORDS.some(
        fw => word.toLowerCase().replace(/[.,!?;:'"]/g, '') === fw
          || word.toLowerCase().replace(/[.,!?;:'"]/g, '').startsWith(fw)
      ),
    }))
  }, [])

  // ── Initialise Web Speech API ──────────────────────────────────────────────
  const initRecognition = useCallback(() => {
    if (!isSupported) return null
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    const rec = new SpeechRecognition()
    rec.continuous = true
    rec.interimResults = true
    rec.lang = 'en-US'
    rec.maxAlternatives = 1

    rec.onresult = (event) => {
      let interim = ''
      let finalChunk = ''

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i]
        const text = result[0].transcript
        if (result.isFinal) {
          finalChunk += text + ' '
          detectFillers(text)
        } else {
          interim += text
        }
      }

      if (finalChunk) {
        fullTranscriptRef.current += finalChunk
        setTranscript(fullTranscriptRef.current)
        onResult?.(fullTranscriptRef.current, finalChunk.trim())
      }
      setInterimTranscript(interim)
    }

    rec.onerror = (event) => {
      // network errors — restart silently
      if (event.error === 'network' || event.error === 'no-speech') {
        if (isListeningRef.current) {
          restartTimerRef.current = setTimeout(() => {
            if (isListeningRef.current) rec.start()
          }, 300)
        }
        return
      }
      // aborted means we intentionally stopped
      if (event.error === 'aborted') return
      console.warn('Speech recognition error:', event.error)
    }

    rec.onend = () => {
      setInterimTranscript('')
      // Auto-restart while still supposed to be listening
      if (isListeningRef.current) {
        restartTimerRef.current = setTimeout(() => {
          if (isListeningRef.current) {
            try { rec.start() } catch {}
          }
        }, 200)
      } else {
        setIsListening(false)
        onEnd?.(fullTranscriptRef.current, fillerCountsRef.current)
      }
    }

    return rec
  }, [isSupported, detectFillers, onResult, onEnd])

  // ── Start listening ────────────────────────────────────────────────────────
  const start = useCallback(() => {
    if (!isSupported || isListeningRef.current) return
    const rec = initRecognition()
    if (!rec) return
    recognitionRef.current = rec
    isListeningRef.current = true
    setIsListening(true)
    try { rec.start() } catch {}
  }, [isSupported, initRecognition])

  // ── Stop listening ─────────────────────────────────────────────────────────
  const stop = useCallback(() => {
    isListeningRef.current = false
    if (restartTimerRef.current) clearTimeout(restartTimerRef.current)
    if (recognitionRef.current) {
      try { recognitionRef.current.stop() } catch {}
    }
    setIsListening(false)
    setInterimTranscript('')
    return {
      transcript: fullTranscriptRef.current,
      fillerCounts: fillerCountsRef.current,
      totalFillers: Object.values(fillerCountsRef.current).reduce((a, b) => a + b, 0),
    }
  }, [])

  // ── Reset all state ────────────────────────────────────────────────────────
  const reset = useCallback(() => {
    stop()
    fullTranscriptRef.current = ''
    fillerCountsRef.current = {}
    setTranscript('')
    setInterimTranscript('')
    setFillerCounts({})
    setTotalFillers(0)
  }, [stop])

  // ── Cleanup ────────────────────────────────────────────────────────────────
  useEffect(() => {
    return () => {
      isListeningRef.current = false
      if (restartTimerRef.current) clearTimeout(restartTimerRef.current)
      if (recognitionRef.current) try { recognitionRef.current.abort() } catch {}
    }
  }, [])

  return {
    transcript,
    interimTranscript,
    fillerCounts,
    totalFillers,
    isListening,
    isSupported,
    start,
    stop,
    reset,
    getHighlightedWords,
  }
}
