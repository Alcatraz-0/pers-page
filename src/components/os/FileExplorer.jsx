import { useEffect, useMemo, useState } from 'react'
import {
  VFS_HOME,
  listDir,
  readFile,
  resolvePath,
  formatPromptPath,
} from '../../os/vfs'

export default function FileExplorer({
  initialPath = '~',
  initialFile = null,
  onNavigateHref,
}) {
  const startDir = useMemo(() => resolvePath(VFS_HOME, initialPath), [initialPath])
  const [cwd, setCwd] = useState(startDir)
  const [history, setHistory] = useState([startDir])
  const [historyIdx, setHistoryIdx] = useState(0)
  const [showHidden, setShowHidden] = useState(false)
  const [selectedName, setSelectedName] = useState(initialFile)

  // Sync if props change (e.g. clicking a shortcut targeting an existing window id)
  useEffect(() => {
    setCwd(startDir)
    setHistory([startDir])
    setHistoryIdx(0)
    setSelectedName(initialFile)
  }, [startDir, initialFile])

  const listing = useMemo(() => {
    const res = listDir(cwd, '', { all: showHidden })
    if (!res.ok) return { ok: false, entries: [], error: res.error }
    // Folders first, then files, alphabetical within each group
    const sorted = [...res.entries].sort((a, b) => {
      if (a.type !== b.type) return a.type === 'dir' ? -1 : 1
      return a.name.localeCompare(b.name)
    })
    return { ok: true, entries: sorted }
  }, [cwd, showHidden])

  const preview = useMemo(() => {
    if (!selectedName) return null
    const res = readFile(cwd, selectedName)
    return res.ok ? res : null
  }, [cwd, selectedName])

  const navigateTo = (targetDir) => {
    const nextAbs = resolvePath(cwd, targetDir)
    const check = listDir(nextAbs, '', { all: showHidden })
    if (!check.ok) return
    const nextHist = history.slice(0, historyIdx + 1)
    nextHist.push(nextAbs)
    setHistory(nextHist)
    setHistoryIdx(nextHist.length - 1)
    setCwd(nextAbs)
    setSelectedName(null)
  }

  const handleBack = () => {
    if (historyIdx <= 0) return
    const nextIdx = historyIdx - 1
    setHistoryIdx(nextIdx)
    setCwd(history[nextIdx])
    setSelectedName(null)
  }

  const handleUp = () => {
    if (cwd === '/') return
    navigateTo('..')
  }

  const handleHome = () => {
    if (cwd === VFS_HOME) {
      setSelectedName(null)
      return
    }
    navigateTo('~')
  }

  const handleEntryClick = (entry) => {
    if (entry.type === 'dir') {
      navigateTo(entry.name)
    } else {
      setSelectedName(entry.name)
    }
  }

  const isPdf = Boolean(preview?.href && preview.href.toLowerCase().endsWith('.pdf'))
  const isHashHref = Boolean(preview?.href && preview.href.startsWith('#'))

  const handleOpenHref = (e) => {
    if (!preview?.href) return
    if (isHashHref && onNavigateHref) {
      e.preventDefault()
      onNavigateHref(preview.href)
    }
  }

  return (
    <div className="os-fe">
      <div className="os-fe-toolbar" role="toolbar" aria-label="File Explorer controls">
        <button
          type="button"
          className="os-fe-btn"
          onClick={handleBack}
          disabled={historyIdx <= 0}
          aria-label="Back to previous folder"
        >
          ← Back
        </button>
        <button
          type="button"
          className="os-fe-btn"
          onClick={handleUp}
          disabled={cwd === '/'}
          aria-label="Up one folder"
        >
          ↑ Up
        </button>
        <button
          type="button"
          className="os-fe-btn"
          onClick={handleHome}
          aria-label="Go to home directory"
        >
          ~ Home
        </button>
        <button
          type="button"
          className={`os-fe-btn${showHidden ? ' os-fe-btn--active' : ''}`}
          aria-pressed={showHidden}
          onClick={() => setShowHidden(prev => !prev)}
        >
          {showHidden ? '◉ Hidden: ON' : '○ Show Hidden'}
        </button>
      </div>

      <div className="os-fe-address">
        <span className="os-fe-address-label">Address</span>
        <div className="os-fe-address-value" aria-live="polite">
          {formatPromptPath(cwd)}
        </div>
      </div>

      <div className="os-fe-split">
        <div className="os-fe-list-pane" role="listbox" aria-label={`Files in ${formatPromptPath(cwd)}`}>
          {listing.entries.length === 0 ? (
            <p className="os-fe-empty">(empty folder)</p>
          ) : (
            listing.entries.map((entry) => {
              const isSelected = entry.type === 'file' && entry.name === selectedName
              const isHidden = entry.name.startsWith('.')
              const icon = entry.type === 'dir' ? '📁' : isHidden ? '🔐' : '📄'
              return (
                <button
                  key={entry.name}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className={`os-fe-item${isSelected ? ' os-fe-item--selected' : ''}${isHidden ? ' os-fe-item--hidden' : ''}`}
                  onClick={() => handleEntryClick(entry)}
                >
                  <span className="os-fe-item-icon" aria-hidden="true">{icon}</span>
                  <span className="os-fe-item-name">
                    {entry.name}{entry.type === 'dir' ? '/' : ''}
                  </span>
                </button>
              )
            })
          )}
        </div>

        <div className="os-fe-preview-pane" aria-label="File preview">
          {preview ? (
            <>
              <div className="os-fe-preview-head">
                <div className="os-fe-preview-meta">
                  <strong className="os-fe-preview-name">{selectedName}</strong>
                  <span className="os-fe-preview-path">{formatPromptPath(preview.path)}</span>
                </div>
                {preview.href && (
                  <a
                    href={preview.href}
                    target={isHashHref ? undefined : '_blank'}
                    rel={isHashHref ? undefined : 'noopener noreferrer'}
                    className="os-fe-open-link"
                    onClick={handleOpenHref}
                  >
                    {isPdf ? 'OPEN PDF ↗' : 'OPEN LINK ↗'}
                  </a>
                )}
              </div>
              <pre className="os-fe-preview-content">{preview.content}</pre>
            </>
          ) : (
            <div className="os-fe-preview-placeholder">
              <p className="os-fe-placeholder-title">{formatPromptPath(cwd)}</p>
              <p className="os-fe-placeholder-sub">
                Select a file to preview its contents, or click a folder to open it.
              </p>
              {cwd === VFS_HOME && !showHidden && (
                <p className="os-fe-placeholder-hint">
                  Tip: toggle <strong>Show Hidden</strong> to inspect dotfiles.
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="os-fe-statusbar">
        <span>{listing.entries.length} object{listing.entries.length === 1 ? '' : 's'}</span>
        <span>{selectedName ? `Selected: ${selectedName}` : formatPromptPath(cwd)}</span>
      </div>
    </div>
  )
}
