import { useState, useEffect, useRef } from 'react'
import { useActiveSection } from '../hooks/useActiveSection'
import { useModalA11y } from '../hooks/useModalA11y'
import { useTheme } from '../theme/ThemeContext'
import { SKINS } from '../theme/registry'
import { playClick, playGameOver, startAmbient, stopAmbient } from '../utils/sound'
import { storageSet } from '../utils/storage'

const NAV_IDS    = ['now', 'resume', 'stats', 'projects', 'research', 'skills', 'contact']
const NAV_LABELS = ['NOW', 'RESUME', 'STATS', 'PROJECTS', 'RESEARCH', 'SKILLS', 'CONTACT']

function W98Dialog({ onClose }) {
  const modalRef = useRef(null)
  useModalA11y(modalRef, onClose)

  return (
    <div className="w98-dialog-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
      <div
        ref={modalRef}
        className="w98-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="w98-close-dialog-title"
        tabIndex={-1}
      >
        <div className="w98-dialog-titlebar">
          <span className="w98-dialog-icon" aria-hidden="true">⚠</span>
          <span id="w98-close-dialog-title" className="w98-dialog-title">Portfolio.exe</span>
          <button type="button" className="w98-ctrl w98-close-sm" onClick={onClose} aria-label="Close dialog">✕</button>
        </div>
        <div className="w98-dialog-body">
          <span className="w98-dialog-big-icon" aria-hidden="true">🚫</span>
          <div className="w98-dialog-text">
            <p>This operation cannot be completed.</p>
            <p>Cannot close <strong>Anand's Portfolio</strong>.</p>
            <p className="w98-dialog-sub">Error code: 0x000000HR (HIRE_ME_FIRST)</p>
          </div>
        </div>
        <div className="w98-dialog-footer">
          <button type="button" className="w98-btn-ok" data-modal-initial onClick={onClose}>OK</button>
        </div>
      </div>
    </div>
  )
}

function HelpDialog({ onClose }) {
  const modalRef = useRef(null)
  useModalA11y(modalRef, onClose)

  return (
    <div className="w98-dialog-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
      <div
        ref={modalRef}
        className="w98-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="w98-help-dialog-title"
        tabIndex={-1}
      >
        <div className="w98-dialog-titlebar">
          <span className="w98-dialog-icon" aria-hidden="true">❓</span>
          <span id="w98-help-dialog-title" className="w98-dialog-title">Help — Portfolio.exe</span>
          <button type="button" className="w98-ctrl w98-close-sm" onClick={onClose} aria-label="Close help dialog">✕</button>
        </div>
        <div className="w98-dialog-body" style={{ flexDirection: 'column', gap: '0.5rem' }}>
          <div className="w98-dialog-text" style={{ width: '100%' }}>
            <p><strong>KEYBOARD SHORTCUTS</strong></p>
            <p>↑↑↓↓←→←→BA — Secret rainbow mode (+50 coins)</p>
            <p>ESC — Close dialogs, terminal &amp; games</p>
            <p>&nbsp;</p>
            <p><strong>CUSTOMIZATION &amp; FEATURES</strong></p>
            <p>🎨 — Open Display Properties (skins, accents, skies, FX)</p>
            <p>&gt;_ TERM — Try: theme, palette, sky, crt, clean, matrix</p>
            <p>◈ GAMES — Mini-games, Leaderboard &amp; Shop (bottom-right)</p>
            <p>_ — Collapse or restore menu bar</p>
            <p>&nbsp;</p>
            <p><strong>CONTACT</strong></p>
            <p>anand.01ntgy@gmail.com</p>
          </div>
        </div>
        <div className="w98-dialog-footer">
          <button type="button" className="w98-btn-ok" data-modal-initial onClick={onClose}>OK</button>
        </div>
      </div>
    </div>
  )
}

function ResumeBtn() {
  const [burst, setBurst] = useState(false)
  const timerRef = useRef(null)

  useEffect(() => () => clearTimeout(timerRef.current), [])

  const handleClick = () => {
    playClick()
    setBurst(true)
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setBurst(false), 700)
  }

  return (
    <a
      href="/resume.pdf"
      download="Anand_Meena_Resume.pdf"
      className={`w98-menu-btn resume-dl-btn${burst ? ' coin-burst' : ''}`}
      onClick={handleClick}
      title="Download Resume (PDF)"
    >
      {burst ? '★ GET!' : '↓ RESUME'}
    </a>
  )
}

function useClock() {
  const fmt = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  const [time, setTime] = useState(fmt)
  useEffect(() => {
    const id = setInterval(() => setTime(prev => { const next = fmt(); return next === prev ? prev : next }), 30_000)
    return () => clearInterval(id)
  }, [])
  return time
}

export default function Nav({ onOpenDisplay, musicOn: musicProp, onToggleMusic }) {
  const { resolved, cleanMode, toggleMode, setCleanMode } = useTheme()
  const [menuOpen, setMenuOpen]     = useState(false)
  const [minimized, setMinimized]   = useState(false)
  const [showClose, setShowClose]   = useState(false)
  const [showHelp, setShowHelp]     = useState(false)
  const [localMusic, setLocalMusic] = useState(false)
  const active = useActiveSection(NAV_IDS)
  const time = useClock()

  const musicOn = typeof musicProp === 'boolean' ? musicProp : localMusic
  const dark = resolved.isDark
  const skinSpec = SKINS[resolved.activeSkinId] ?? SKINS.classic

  useEffect(() => {
    if (typeof musicProp === 'boolean') return undefined
    const onVisibility = () => {
      if (document.hidden) stopAmbient()
      else if (localMusic) startAmbient()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      stopAmbient()
    }
  }, [localMusic, musicProp])

  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e) => { if (e.key === 'Escape') setMenuOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen])

  const handleMusic = () => {
    playClick()
    if (onToggleMusic) {
      onToggleMusic()
      return
    }
    const next = !localMusic
    setLocalMusic(next)
    if (next) startAmbient()
    else stopAmbient()
    storageSet('ambient-music', next ? 'on' : 'off')
  }

  const handleMinimize = () => {
    playClick()
    setMinimized(m => !m)
  }

  const handleTheme = () => {
    playClick()
    if (resolved.isSingleModeSkin) {
      onOpenDisplay?.('skin')
      return
    }
    toggleMode()
  }

  const handleDisplay = () => {
    playClick()
    onOpenDisplay?.('skin')
  }

  const handleHelp  = () => { playClick(); setShowHelp(true) }
  const handleClose = () => { playGameOver(); setShowClose(true) }

  const modeTitle = resolved.isSingleModeSkin
    ? `Mode fixed by ${skinSpec.label} — open Display Properties`
    : (dark ? 'Switch to Light Mode' : 'Switch to Dark Mode')

  return (
    <>
      <header className="w98-chrome">

        {/* ── Title bar ── */}
        <div className="w98-titlebar">
          <div className="w98-title-left">
            <img
              src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Crect x='1' y='1' width='6' height='6' fill='%23ff4444'/%3E%3Crect x='9' y='1' width='6' height='6' fill='%2344ff44'/%3E%3Crect x='1' y='9' width='6' height='6' fill='%234444ff'/%3E%3Crect x='9' y='9' width='6' height='6' fill='%23ffff44'/%3E%3C/svg%3E"
              alt=""
              className="w98-title-icon"
            />
            <span className="w98-title-text">
              Anand_Meena_Portfolio.exe
            </span>
          </div>
          <div className="w98-controls">
            <button
              type="button"
              className="w98-ctrl"
              onClick={handleMinimize}
              title={minimized ? 'Restore menu bar' : 'Minimize menu bar'}
              aria-label={minimized ? 'Restore menu bar' : 'Minimize menu bar'}
              aria-pressed={minimized}
            >
              {minimized ? '▲' : '_'}
            </button>
            <button
              type="button"
              className={`w98-ctrl${musicOn ? ' w98-theme-ctrl' : ''}`}
              onClick={handleMusic}
              title={musicOn ? 'Stop Music' : 'Play Chiptune Music'}
              aria-label={musicOn ? 'Stop chiptune music' : 'Play chiptune music'}
              aria-pressed={musicOn}
            >
              {musicOn ? '♪' : '♩'}
            </button>
            <button
              type="button"
              className="w98-ctrl w98-theme-ctrl"
              onClick={handleTheme}
              title={modeTitle}
              aria-label={modeTitle}
              aria-pressed={resolved.isSingleModeSkin ? undefined : dark}
            >
              {dark ? '☀' : '🌙'}
            </button>
            <button type="button" className="w98-ctrl" onClick={handleHelp} title="Help" aria-label="Open help dialog">
              ?
            </button>
            <button type="button" className="w98-ctrl w98-close" onClick={handleClose} title="Close" aria-label="Attempt to close window">
              ✕
            </button>
          </div>
        </div>

        {/* ── Menu bar ── */}
        {!minimized && (
          <div className="w98-menubar">
            <div className="w98-menubar-left">
              <a
                href="#hero"
                className="w98-logo"
                aria-label="Anand Meena home"
                onClick={(e) => {
                  e.preventDefault()
                  setMenuOpen(false)
                  playClick()
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                }}
              >
                AM<span className="cursor" aria-hidden="true" />
              </a>
              <div className="w98-sep" aria-hidden="true" />
              <nav aria-label="Primary">
                <ul id="primary-nav" className={`w98-nav-links${menuOpen ? ' open' : ''}`}>
                  {NAV_IDS.map((id, i) => (
                    <li key={id}>
                      <a
                        href={`#${id}`}
                        className={`w98-nav-item${active === id ? ' active' : ''}`}
                        aria-current={active === id ? 'location' : undefined}
                        onClick={() => { setMenuOpen(false); playClick() }}
                      >
                        <span className="w98-underline-char">{NAV_LABELS[i][0]}</span>
                        {NAV_LABELS[i].slice(1)}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            </div>

            <div className="w98-menubar-right">
              {cleanMode && (
                <button
                  type="button"
                  className="w98-clean-exit"
                  onClick={() => { playClick(); setCleanMode(false) }}
                >
                  EXIT CLEAN
                </button>
              )}
              <button
                type="button"
                className="w98-ctrl"
                title="Display Properties (skins, accents, skies & FX)"
                aria-label="Open Display Properties"
                onClick={handleDisplay}
                style={{ fontSize: '0.72rem', padding: '0 4px', width: '24px', height: '20px' }}
              >
                🎨
              </button>
              <div className="avail-badge">
                <span className="avail-dot" aria-hidden="true" />
                <span className="avail-label">OPEN TO WORK</span>
              </div>
              <ResumeBtn />
              <div className="w98-tray">
                <time className="w98-tray-time" title="Local time">{time}</time>
              </div>
              <button
                type="button"
                className="w98-hamburger"
                onClick={() => setMenuOpen(o => !o)}
                aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={menuOpen}
                aria-controls="primary-nav"
              >
                {menuOpen ? '✕' : '☰'}
              </button>
            </div>
          </div>
        )}
      </header>

      {showClose && <W98Dialog onClose={() => setShowClose(false)} />}
      {showHelp  && <HelpDialog onClose={() => setShowHelp(false)} />}
    </>
  )
}
