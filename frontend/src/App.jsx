import { useState, useCallback, useRef } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

// ── Constants ──────────────────────────────────────────────────────────────

const ACCEPTED = '.pdf,.png,.jpg,.jpeg,.tiff,.bmp,.webp,.docx,.doc,.pptx,.xlsx'
const API = '/convert'

const FILE_ICONS = {
  pdf: '📄', png: '🖼️', jpg: '🖼️', jpeg: '🖼️',
  tiff: '🖼️', bmp: '🖼️', webp: '🖼️',
  docx: '📝', doc: '📝', pptx: '📊', xlsx: '📊',
}

function getIcon(filename) {
  const ext = filename?.split('.').pop()?.toLowerCase()
  return FILE_ICONS[ext] || '📎'
}

// ── Styles (inline for single-file simplicity) ─────────────────────────────

const S = {
  app: {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    padding: '0',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '18px 32px',
    borderBottom: '1px solid var(--border)',
    background: 'var(--surface)',
  },
  logo: {
    fontSize: '22px',
    fontWeight: 700,
    letterSpacing: '-0.5px',
    color: 'var(--text)',
  },
  badge: {
    fontSize: '11px',
    fontWeight: 600,
    background: 'var(--accent-glow)',
    color: 'var(--accent)',
    border: '1px solid var(--accent)',
    borderRadius: '99px',
    padding: '2px 8px',
    letterSpacing: '0.5px',
    textTransform: 'uppercase',
  },
  main: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    padding: '32px',
    gap: '24px',
    maxWidth: '1200px',
    margin: '0 auto',
    width: '100%',
  },
  dropzone: (isDragging) => ({
    border: `2px dashed ${isDragging ? 'var(--accent)' : 'var(--border)'}`,
    background: isDragging ? 'var(--accent-glow)' : 'var(--surface)',
    borderRadius: 'var(--radius)',
    padding: '48px 32px',
    textAlign: 'center',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    outline: 'none',
  }),
  dropIcon: {
    fontSize: '48px',
    marginBottom: '12px',
    display: 'block',
  },
  dropTitle: {
    fontSize: '18px',
    fontWeight: 600,
    marginBottom: '6px',
  },
  dropSub: {
    fontSize: '13px',
    color: 'var(--muted)',
    marginBottom: '16px',
  },
  browseBtn: {
    display: 'inline-block',
    padding: '8px 20px',
    background: 'var(--accent)',
    color: '#fff',
    borderRadius: '8px',
    fontSize: '13px',
    fontWeight: 600,
    cursor: 'pointer',
    border: 'none',
    transition: 'opacity 0.15s',
  },
  fileChip: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    background: 'var(--surface2)',
    border: '1px solid var(--border)',
    borderRadius: '8px',
    padding: '10px 14px',
    fontSize: '14px',
  },
  convertBtn: (loading) => ({
    padding: '12px 28px',
    background: loading ? 'var(--surface2)' : 'var(--accent)',
    color: loading ? 'var(--muted)' : '#fff',
    border: 'none',
    borderRadius: '8px',
    fontSize: '15px',
    fontWeight: 600,
    cursor: loading ? 'not-allowed' : 'pointer',
    transition: 'all 0.15s',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    alignSelf: 'flex-start',
  }),
  errorBox: {
    background: 'rgba(248,113,113,0.1)',
    border: '1px solid var(--red)',
    color: 'var(--red)',
    borderRadius: '8px',
    padding: '12px 16px',
    fontSize: '14px',
  },
  resultPanel: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '20px',
    flex: 1,
  },
  panel: {
    background: 'var(--surface)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius)',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    minHeight: '480px',
  },
  panelHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '12px 16px',
    borderBottom: '1px solid var(--border)',
    fontSize: '13px',
    fontWeight: 600,
    color: 'var(--muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.6px',
  },
  panelBody: {
    flex: 1,
    overflow: 'auto',
    padding: '20px',
  },
  rawCode: {
    fontFamily: 'var(--mono)',
    fontSize: '13px',
    lineHeight: '1.7',
    color: 'var(--text)',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
  },
  copyBtn: {
    padding: '4px 12px',
    background: 'var(--surface2)',
    color: 'var(--text)',
    border: '1px solid var(--border)',
    borderRadius: '6px',
    fontSize: '12px',
    cursor: 'pointer',
    fontWeight: 500,
  },
  dlBtn: {
    padding: '4px 12px',
    background: 'var(--green)',
    color: '#0f1117',
    border: 'none',
    borderRadius: '6px',
    fontSize: '12px',
    fontWeight: 600,
    cursor: 'pointer',
  },
  statRow: {
    display: 'flex',
    gap: '16px',
    alignItems: 'center',
    padding: '8px 16px',
    borderTop: '1px solid var(--border)',
    fontSize: '12px',
    color: 'var(--muted)',
  },
  statChip: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
  },
  loadingBar: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '16px',
    padding: '60px 20px',
    color: 'var(--muted)',
    fontSize: '14px',
  },
  spinner: {
    width: '36px',
    height: '36px',
    border: '3px solid var(--border)',
    borderTop: '3px solid var(--accent)',
    borderRadius: '50%',
    animation: 'spin 0.9s linear infinite',
  },
}

// ── Spinner keyframes injected globally ───────────────────────────────────

const styleEl = document.createElement('style')
styleEl.textContent = `
  @keyframes spin { to { transform: rotate(360deg); } }
  .md-preview h1 { font-size: 1.6em; font-weight: 700; margin: 1em 0 0.4em; color: var(--text); }
  .md-preview h2 { font-size: 1.3em; font-weight: 600; margin: 0.9em 0 0.3em; color: var(--text); }
  .md-preview h3 { font-size: 1.1em; font-weight: 600; margin: 0.8em 0 0.2em; color: var(--text); }
  .md-preview p  { margin: 0.5em 0; color: var(--text); font-size: 14px; line-height: 1.75; }
  .md-preview ul, .md-preview ol { padding-left: 1.4em; margin: 0.5em 0; }
  .md-preview li { margin: 0.2em 0; font-size: 14px; color: var(--text); }
  .md-preview code { font-family: var(--mono); font-size: 12px; background: var(--surface2); padding: 2px 6px; border-radius: 4px; color: var(--accent); }
  .md-preview pre { background: var(--surface2); border: 1px solid var(--border); border-radius: 8px; padding: 14px; overflow-x: auto; margin: 0.8em 0; }
  .md-preview pre code { background: transparent; padding: 0; color: var(--text); font-size: 12.5px; }
  .md-preview table { border-collapse: collapse; width: 100%; margin: 0.8em 0; font-size: 13px; }
  .md-preview th, .md-preview td { border: 1px solid var(--border); padding: 7px 12px; text-align: left; }
  .md-preview th { background: var(--surface2); font-weight: 600; color: var(--accent); }
  .md-preview blockquote { border-left: 3px solid var(--accent); margin: 0.8em 0; padding: 8px 16px; background: var(--accent-glow); color: var(--muted); font-style: italic; border-radius: 0 6px 6px 0; }
  .md-preview a { color: var(--accent); }
  .md-preview hr { border: none; border-top: 1px solid var(--border); margin: 1em 0; }
`
document.head.appendChild(styleEl)

// ── Component ─────────────────────────────────────────────────────────────

export default function App() {
  const [file, setFile] = useState(null)
  const [isDragging, setIsDragging] = useState(false)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [copied, setCopied] = useState(false)
  const [view, setView] = useState('preview') // 'preview' | 'raw'
  const inputRef = useRef()

  const handleFile = (f) => {
    if (!f) return
    setFile(f)
    setResult(null)
    setError(null)
  }

  const onDrop = useCallback((e) => {
    e.preventDefault()
    setIsDragging(false)
    const f = e.dataTransfer.files[0]
    if (f) handleFile(f)
  }, [])

  const onDragOver = (e) => { e.preventDefault(); setIsDragging(true) }
  const onDragLeave = () => setIsDragging(false)

  const convert = async () => {
    if (!file || loading) return
    setLoading(true)
    setError(null)
    setResult(null)

    const form = new FormData()
    form.append('file', file)

    try {
      const res = await fetch(API, { method: 'POST', body: form })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || 'Conversion failed')
      setResult(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const download = () => {
    if (!result) return
    const blob = new Blob([result.markdown], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${result.filename.replace(/\.[^.]+$/, '')}.md`
    a.click()
    URL.revokeObjectURL(url)
  }

  const copy = () => {
    if (!result) return
    navigator.clipboard.writeText(result.markdown)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div style={S.app}>
      {/* Header */}
      <header style={S.header}>
        <span style={S.logo}>◈ Marker</span>
        <span style={S.badge}>Local</span>
        <span style={{ marginLeft: 'auto', fontSize: '13px', color: 'var(--muted)' }}>
          Document → Markdown Converter
        </span>
      </header>

      <main style={S.main}>
        {/* Drop zone */}
        <div
          style={S.dropzone(isDragging)}
          onDrop={onDrop}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onClick={() => inputRef.current?.click()}
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
          role="button"
          aria-label="Upload document"
        >
          <span style={S.dropIcon}>📂</span>
          <div style={S.dropTitle}>Drop your document here</div>
          <div style={S.dropSub}>PDF · DOCX · PPTX · XLSX · Images (PNG, JPG, TIFF, WebP)</div>
          <button style={S.browseBtn} onClick={(e) => { e.stopPropagation(); inputRef.current?.click() }}>
            Browse files
          </button>
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED}
            style={{ display: 'none' }}
            onChange={(e) => handleFile(e.target.files[0])}
          />
        </div>

        {/* Selected file */}
        {file && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={S.fileChip}>
              <span>{getIcon(file.name)}</span>
              <span style={{ fontWeight: 500 }}>{file.name}</span>
              <span style={{ color: 'var(--muted)', fontSize: '12px' }}>
                ({(file.size / 1024).toFixed(1)} KB)
              </span>
            </div>
            <button style={S.convertBtn(loading)} onClick={convert} disabled={loading}>
              {loading ? (
                <>
                  <div style={S.spinner} />
                  Converting…
                </>
              ) : '⚡ Convert to Markdown'}
            </button>
            <button
              style={{ ...S.copyBtn, background: 'transparent', border: '1px solid var(--border)' }}
              onClick={() => { setFile(null); setResult(null); setError(null) }}
            >
              ✕ Clear
            </button>
          </div>
        )}

        {/* Error */}
        {error && <div style={S.errorBox}>⚠ {error}</div>}

        {/* Loading state */}
        {loading && (
          <div style={{ ...S.panel, minHeight: '200px' }}>
            <div style={S.loadingBar}>
              <div style={S.spinner} />
              <span>Converting with Marker — this may take a moment for large documents…</span>
            </div>
          </div>
        )}

        {/* Result */}
        {result && !loading && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {/* Tab bar */}
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              {['preview', 'raw'].map((v) => (
                <button
                  key={v}
                  onClick={() => setView(v)}
                  style={{
                    padding: '6px 16px',
                    borderRadius: '8px',
                    border: '1px solid var(--border)',
                    background: view === v ? 'var(--accent)' : 'var(--surface)',
                    color: view === v ? '#fff' : 'var(--muted)',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    textTransform: 'capitalize',
                  }}
                >
                  {v === 'preview' ? '👁 Preview' : '{ } Raw'}
                </button>
              ))}
              <div style={{ marginLeft: 'auto', display: 'flex', gap: '8px' }}>
                <button style={S.copyBtn} onClick={copy}>
                  {copied ? '✓ Copied!' : '⎘ Copy'}
                </button>
                <button style={S.dlBtn} onClick={download}>
                  ↓ Download .md
                </button>
              </div>
            </div>

            {/* Content panel */}
            <div style={S.panel}>
              <div style={S.panelBody}>
                {view === 'preview' ? (
                  <div className="md-preview">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {result.markdown}
                    </ReactMarkdown>
                  </div>
                ) : (
                  <pre style={S.rawCode}>{result.markdown}</pre>
                )}
              </div>
              <div style={S.statRow}>
                <span style={S.statChip}>📎 {result.filename}</span>
                <span style={S.statChip}>📝 {result.word_count.toLocaleString()} words</span>
                <span style={S.statChip}>🔤 {result.markdown.length.toLocaleString()} chars</span>
                <span style={{ ...S.statChip, color: 'var(--green)' }}>✓ Job {result.job_id}</span>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
