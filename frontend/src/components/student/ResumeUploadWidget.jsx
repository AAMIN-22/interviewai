import { useState, useRef } from 'react'
import { resumeAPI } from '../../services/api'
import { Card, Btn, Spinner, ProgressBar, ProgressRing, SectionTitle, Chip, scoreColor } from '../ui'
import { T } from '../../utils/theme'
import { fmtFileSize, fmtDate } from '../../utils/format'
import toast from 'react-hot-toast'

/**
 * ResumeUploadWidget — drag-and-drop PDF upload + ATS score display.
 * Can be used standalone in ResumePage or embedded in other pages.
 *
 * Props:
 *  onUploaded(resumeData) — called after successful upload
 *  compact               — boolean, shows smaller version
 *  existingResume        — pre-existing resume data to display
 */
export function ResumeUploadWidget({ onUploaded, compact = false, existingResume = null }) {
  const [dragOver, setDragOver]     = useState(false)
  const [uploading, setUploading]   = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [resume, setResume]         = useState(existingResume)
  const [parseSteps, setParseSteps] = useState([])
  const fileRef = useRef()

  const PARSE_STEPS = [
    { label: 'Reading PDF text…',        color: T.blue   },
    { label: 'Extracting skills…',       color: T.cyan   },
    { label: 'Detecting keywords…',      color: T.neon   },
    { label: 'Calculating ATS score…',   color: T.green  },
    { label: 'Building suggestions…',    color: T.yellow },
  ]

  const handleFile = async (file) => {
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Only PDF files are accepted.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File too large. Maximum size is 5 MB.')
      return
    }

    setUploading(true)
    setParseSteps([])
    setUploadProgress(0)

    // Simulate parse step animation
    const stepInterval = setInterval(() => {
      setParseSteps(p => {
        if (p.length >= PARSE_STEPS.length) { clearInterval(stepInterval); return p }
        return [...p, PARSE_STEPS[p.length]]
      })
      setUploadProgress(p => Math.min(p + 18, 90))
    }, 400)

    try {
      const { data } = await resumeAPI.upload(file)
      clearInterval(stepInterval)
      setParseSteps(PARSE_STEPS)
      setUploadProgress(100)
      setTimeout(() => {
        setResume(data)
        setUploading(false)
        onUploaded?.(data)
        toast.success('Resume uploaded & analysed!')
      }, 400)
    } catch (err) {
      clearInterval(stepInterval)
      setUploading(false)
      setUploadProgress(0)
      setParseSteps([])
      toast.error(err.response?.data?.detail || 'Upload failed. Please try again.')
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer?.files[0] || e.target?.files[0]
    if (file) handleFile(file)
  }

  const clearResume = (e) => {
    e.stopPropagation()
    setResume(null)
    setParseSteps([])
    setUploadProgress(0)
  }

  // ── Compact mode (just a drop zone) ───────────────────────────────────────
  if (compact) {
    return (
      <div
        style={{ border: `2px dashed ${dragOver ? T.blue : T.cardBorder}`, borderRadius: 12, padding: '24px 20px', cursor: 'pointer', background: dragOver ? `${T.blue}08` : 'transparent', transition: 'all .3s', textAlign: 'center' }}
        onDragOver={e => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileRef.current?.click()}
      >
        <input ref={fileRef} type="file" accept=".pdf" style={{ display: 'none' }} onChange={handleDrop} />
        {uploading ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'center' }}>
            <Spinner size={18} />
            <span style={{ fontSize: 13, color: T.blue }}>Analysing…</span>
          </div>
        ) : resume ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'center' }}>
            <span style={{ color: T.green }}>✅</span>
            <span style={{ fontSize: 13, color: T.text }}>{resume.filename}</span>
            <span style={{ fontSize: 12, color: T.green, fontWeight: 700 }}>ATS: {Math.round(resume.ats_score || 0)}%</span>
            <button onClick={clearResume} style={{ background: 'none', border: 'none', color: T.faint, cursor: 'pointer', fontSize: 14 }}>✕</button>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'center' }}>
            <span style={{ fontSize: 20 }}>📄</span>
            <span style={{ fontSize: 13, color: T.muted }}>Drop PDF or click to upload</span>
          </div>
        )}
      </div>
    )
  }

  // ── Full mode ──────────────────────────────────────────────────────────────
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>

      {/* Upload column */}
      <div>
        <SectionTitle>📤 Upload Resume</SectionTitle>

        {/* Drop zone */}
        <div
          style={{ border: `2px dashed ${dragOver ? T.blue : T.cardBorder}`, borderRadius: 14, padding: uploading ? '28px 20px' : '44px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, cursor: uploading ? 'default' : 'pointer', background: dragOver ? `${T.blue}08` : 'transparent', transition: 'all .3s', marginBottom: 16 }}
          onDragOver={e => { e.preventDefault(); if (!uploading) setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => { if (!uploading) fileRef.current?.click() }}
        >
          <input ref={fileRef} type="file" accept=".pdf" style={{ display: 'none' }} onChange={handleDrop} />

          {uploading ? (
            <>
              {/* Parse animation */}
              <div style={{ width: '100%', maxWidth: 300 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ fontSize: 12, color: T.blue }}>Analysing resume…</span>
                  <span style={{ fontSize: 12, color: T.blue, fontWeight: 700 }}>{uploadProgress}%</span>
                </div>
                <ProgressBar value={uploadProgress} color={`linear-gradient(90deg, ${T.blue}, ${T.cyan})`} height={6} />
                <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {parseSteps.map((step, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, animation: 'fadeUp .3s ease', fontSize: 13 }}>
                      <span style={{ color: step.color, fontWeight: 700 }}>✓</span>
                      <span style={{ color: T.muted }}>{step.label}</span>
                    </div>
                  ))}
                  {parseSteps.length < PARSE_STEPS.length && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Spinner size={14} />
                      <span style={{ fontSize: 13, color: T.blue }}>{PARSE_STEPS[parseSteps.length]?.label}</span>
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : resume ? (
            <>
              <div style={{ fontSize: 44 }}>✅</div>
              <div style={{ fontFamily: "'Syne', sans-serif", fontWeight: 700, fontSize: 16, color: T.green }}>Resume Uploaded!</div>
              <div style={{ fontSize: 13, color: T.muted }}>{resume.filename}</div>
              <div style={{ fontSize: 12, color: T.faint }}>{fmtFileSize(resume.file_size)} · {fmtDate(resume.uploaded_at)}</div>
              <Btn size="sm" variant="ghost" onClick={clearResume}>Replace File</Btn>
            </>
          ) : (
            <>
              <div style={{ fontSize: 48, animation: 'float 3s ease-in-out infinite' }}>📄</div>
              <div style={{ fontFamily: "'Syne', sans-serif", fontWeight: 700, fontSize: 17, color: T.text }}>
                Drop your resume here
              </div>
              <div style={{ fontSize: 13, color: T.muted }}>or click to browse</div>
              <span style={{ background: 'rgba(255,255,255,.04)', border: `1px solid ${T.cardBorder}`, padding: '3px 12px', borderRadius: 6, fontSize: 11, color: T.faint }}>
                PDF only · Max 5 MB
              </span>
            </>
          )}
        </div>

        {/* Tips */}
        <div style={{ background: `${T.yellow}08`, border: `1px solid ${T.yellow}22`, borderRadius: 11, padding: '14px 16px' }}>
          <div style={{ fontFamily: "'Syne', sans-serif", fontWeight: 700, fontSize: 12, color: T.yellow, marginBottom: 9 }}>💡 Resume Tips</div>
          {[
            'Keep it to 1 page for freshers',
            'Use bullet points not paragraphs',
            'Quantify achievements with numbers',
            'Use standard ATS-friendly fonts',
            'Include measurable impact metrics',
          ].map(t => (
            <div key={t} style={{ fontSize: 12, color: T.muted, marginBottom: 6, display: 'flex', alignItems: 'flex-start', gap: 6 }}>
              <span style={{ color: T.yellow, flexShrink: 0 }}>✦</span>{t}
            </div>
          ))}
        </div>
      </div>

      {/* ATS Score column */}
      <div>
        <SectionTitle>🎯 ATS Score Report</SectionTitle>

        {!resume ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', padding: '48px 20px', background: T.card, border: `1px solid ${T.cardBorder}`, borderRadius: 13 }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>📊</div>
            <div style={{ fontFamily: "'Syne', sans-serif", fontWeight: 700, color: T.text, fontSize: 15, marginBottom: 6 }}>No Resume Uploaded</div>
            <div style={{ fontSize: 13, color: T.muted, maxWidth: 220, lineHeight: 1.6 }}>
              Upload your resume to get an instant ATS score and personalised improvement tips.
            </div>
          </div>
        ) : (
          <div style={{ background: T.card, border: `1px solid ${T.cardBorder}`, borderRadius: 13, padding: 22, animation: 'fadeIn .4s ease' }}>
            {/* Overall ring + label */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 20, paddingBottom: 16, borderBottom: `1px solid ${T.cardBorder}`, marginBottom: 16 }}>
              <ProgressRing
                value={Math.round(resume.ats_score || 0)} size={110} stroke={10}
                color={scoreColor(resume.ats_score || 0)}
              />
              <div>
                <div style={{ fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 32, color: scoreColor(resume.ats_score || 0), letterSpacing: '-1px' }}>
                  {Math.round(resume.ats_score || 0)}%
                </div>
                <div style={{ fontFamily: "'Syne', sans-serif", fontWeight: 700, fontSize: 15, color: T.text, marginBottom: 4 }}>ATS Score</div>
                <div style={{ fontSize: 12, color: T.muted, lineHeight: 1.5 }}>
                  {resume.ats_score >= 80 ? '✅ Excellent — very ATS friendly' :
                   resume.ats_score >= 65 ? '⚠ Good — minor improvements needed' :
                   '❌ Needs work — follow suggestions below'}
                </div>
              </div>
            </div>

            {/* Breakdown bars */}
            {Object.keys(resume.score_breakdown || {}).length > 0 && (
              <div style={{ marginBottom: 16 }}>
                {Object.entries(resume.score_breakdown).map(([k, v]) => (
                  <div key={k} style={{ marginBottom: 11 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <span style={{ fontSize: 12, color: T.muted, textTransform: 'capitalize' }}>{k}</span>
                      <span style={{ fontSize: 12, fontWeight: 700, color: scoreColor(v) }}>{Math.round(v)}%</span>
                    </div>
                    <ProgressBar value={v} color={scoreColor(v)} height={5} />
                  </div>
                ))}
              </div>
            )}

            {/* Skills chips */}
            {resume.extracted_skills?.length > 0 && (
              <div style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 11, color: T.muted, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.5px', marginBottom: 8 }}>Skills Detected</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {resume.extracted_skills.slice(0, 10).map(sk => (
                    <Chip key={sk} color={T.blue}>{sk}</Chip>
                  ))}
                  {resume.extracted_skills.length > 10 && (
                    <Chip color={T.faint}>+{resume.extracted_skills.length - 10} more</Chip>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Suggestions */}
        {resume?.suggestions?.length > 0 && (
          <div style={{ background: T.card, border: `1px solid ${T.cardBorder}`, borderRadius: 13, padding: 18, marginTop: 12, animation: 'fadeIn .5s ease' }}>
            <div style={{ fontFamily: "'Syne', sans-serif", fontWeight: 700, fontSize: 13, color: T.text, marginBottom: 12 }}>🔧 Improvement Suggestions</div>
            {resume.suggestions.map((s, i) => (
              <div key={i} style={{ display: 'flex', gap: 10, marginBottom: 10, alignItems: 'flex-start' }}>
                <div style={{ width: 20, height: 20, borderRadius: '50%', background: `linear-gradient(135deg, ${T.blue}, ${T.neon})`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700, color: '#fff', flexShrink: 0, marginTop: 1 }}>{i + 1}</div>
                <div style={{ fontSize: 12, color: T.muted, lineHeight: 1.6 }}>{s}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
