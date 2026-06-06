import { useState, useEffect, useRef, useCallback } from 'react'

/**
 * useWebRTC — manages camera + microphone access via browser WebRTC APIs.
 * Provides:
 *  - videoRef       : attach to <video> element
 *  - audioLevel     : 0-100 live microphone volume
 *  - isRecording    : boolean
 *  - startRecording : begin capturing audio chunks
 *  - stopRecording  : stop and return Blob
 *  - permissionState: 'idle' | 'requesting' | 'granted' | 'denied'
 *  - error          : string | null
 */
export function useWebRTC({ videoEnabled = true, audioEnabled = true } = {}) {
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const mediaRecorderRef = useRef(null)
  const chunksRef = useRef([])
  const animFrameRef = useRef(null)
  const analyserRef = useRef(null)
  const audioCtxRef = useRef(null)

  const [permissionState, setPermissionState] = useState('idle')
  const [isRecording, setIsRecording] = useState(false)
  const [audioLevel, setAudioLevel] = useState(0)
  const [error, setError] = useState(null)
  const [hasCamera, setHasCamera] = useState(false)
  const [hasMic, setHasMic] = useState(false)

  // ── Request permissions & start stream ────────────────────────────────────
  const startStream = useCallback(async () => {
    setPermissionState('requesting')
    setError(null)
    try {
      const constraints = {
        video: videoEnabled ? { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' } : false,
        audio: audioEnabled ? { echoCancellation: true, noiseSuppression: true, sampleRate: 44100 } : false,
      }
      const stream = await navigator.mediaDevices.getUserMedia(constraints)
      streamRef.current = stream
      setPermissionState('granted')
      setHasCamera(stream.getVideoTracks().length > 0)
      setHasMic(stream.getAudioTracks().length > 0)

      // Attach video stream
      if (videoRef.current && videoEnabled) {
        videoRef.current.srcObject = stream
        videoRef.current.muted = true // prevent feedback
        await videoRef.current.play().catch(() => {})
      }

      // Set up audio analyser for level visualization
      if (audioEnabled && stream.getAudioTracks().length > 0) {
        audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)()
        analyserRef.current = audioCtxRef.current.createAnalyser()
        analyserRef.current.fftSize = 256
        const src = audioCtxRef.current.createMediaStreamSource(stream)
        src.connect(analyserRef.current)
        startAudioLevelMonitor()
      }
    } catch (err) {
      const msg = err.name === 'NotAllowedError'
        ? 'Camera/microphone permission denied. Please allow access in your browser settings.'
        : err.name === 'NotFoundError'
        ? 'No camera or microphone found on this device.'
        : `Media error: ${err.message}`
      setError(msg)
      setPermissionState('denied')
    }
  }, [videoEnabled, audioEnabled])

  // ── Audio level monitor (runs continuously while stream is active) ─────────
  const startAudioLevelMonitor = useCallback(() => {
    if (!analyserRef.current) return
    const data = new Uint8Array(analyserRef.current.frequencyBinCount)
    const tick = () => {
      if (!analyserRef.current) return
      analyserRef.current.getByteFrequencyData(data)
      const avg = data.reduce((a, b) => a + b, 0) / data.length
      setAudioLevel(Math.min(100, Math.round(avg * 2)))
      animFrameRef.current = requestAnimationFrame(tick)
    }
    animFrameRef.current = requestAnimationFrame(tick)
  }, [])

  // ── Start recording audio ──────────────────────────────────────────────────
  const startRecording = useCallback(() => {
    if (!streamRef.current || isRecording) return
    chunksRef.current = []
    const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
      ? 'audio/webm;codecs=opus'
      : MediaRecorder.isTypeSupported('audio/webm')
      ? 'audio/webm'
      : 'audio/ogg'

    try {
      mediaRecorderRef.current = new MediaRecorder(streamRef.current, { mimeType })
      mediaRecorderRef.current.ondataavailable = e => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data)
      }
      mediaRecorderRef.current.start(100) // collect chunks every 100ms
      setIsRecording(true)
    } catch (err) {
      setError(`Recording failed: ${err.message}`)
    }
  }, [isRecording])

  // ── Stop recording and return audio blob ───────────────────────────────────
  const stopRecording = useCallback(() => {
    return new Promise((resolve) => {
      if (!mediaRecorderRef.current || !isRecording) {
        resolve(null)
        return
      }
      mediaRecorderRef.current.onstop = () => {
        const mimeType = mediaRecorderRef.current?.mimeType || 'audio/webm'
        const blob = new Blob(chunksRef.current, { type: mimeType })
        chunksRef.current = []
        setIsRecording(false)
        resolve(blob)
      }
      mediaRecorderRef.current.stop()
    })
  }, [isRecording])

  // ── Stop all tracks and clean up ──────────────────────────────────────────
  const stopStream = useCallback(() => {
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
    if (mediaRecorderRef.current && isRecording) mediaRecorderRef.current.stop()
    if (audioCtxRef.current) audioCtxRef.current.close().catch(() => {})
    if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop())
    if (videoRef.current) videoRef.current.srcObject = null
    streamRef.current = null
    setIsRecording(false)
    setAudioLevel(0)
    setPermissionState('idle')
  }, [isRecording])

  // ── Cleanup on unmount ─────────────────────────────────────────────────────
  useEffect(() => {
    return () => stopStream()
  }, [])

  // ── Convert blob to base64 for API submission ──────────────────────────────
  const blobToBase64 = useCallback((blob) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onloadend = () => resolve(reader.result.split(',')[1])
      reader.onerror = reject
      reader.readAsDataURL(blob)
    })
  }, [])

  return {
    videoRef,
    audioLevel,
    isRecording,
    permissionState,
    error,
    hasCamera,
    hasMic,
    startStream,
    stopStream,
    startRecording,
    stopRecording,
    blobToBase64,
  }
}
