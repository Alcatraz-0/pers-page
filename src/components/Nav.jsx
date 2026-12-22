import { useState, useEffect, useRef } from 'react'
import { useActiveSection } from '../hooks/useActiveSection'
import { useModalA11y } from '../hooks/useModalA11y'
import { playClick, playGameOver, startAmbient, stopAmbient } from '../utils/sound'
import { getUnlockedPalettes } from '../utils/coins'
import { PALETTE_COLORS_LIGHT, PALETTE_COLORS_DARK } from '../utils/paletteColors'
import { storageSet } from '../utils/storage'

const FREE_PALETTES   = ['hacker', 'arcade', 'cartridge', 'cyberpunk', 'moody', 'ocean', 'seafoam']
const LOCKED_PALETTES = ['synthwave', 'aurora', 'ember', 'neon', 'teal']
const ALL_PALETTES    = [...FREE_PALETTES, ...LOCKED_PALETTES]

function PalettePicker({ dark, palette, setPalette }) {
  const [unlocked, setUnlocked] = useState(getUnlockedPalettes)
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)
  const menuRef = useRef(null)
  const triggerRef = useRef(null)

  useEffect(() => {
    const refresh = () => setUnlocked(getUnlockedPalettes())
    window.addEventListener('palette-unlocked', refresh)
    return () => window.removeEventListener('palette-unlocked', refresh)
  }, [])

  useEffect(() => {
    if (!open) return
    const items = () =>
      Array.from(menuRef.current?.querySelectorAll('[role="menuitemradio"]:not([disabled])') || [])

    // Focus the currently checked swatch (or first enabled swatch) on open
    const enabled = items()
    const current = enabled.find(b => b.getAttribute('aria-checked') === 'true') || enabled[0]
    current?.focus({ preventScroll: true })

    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        e.stopImmediatePropagation()
        setOpen(false)
        triggerRef.current?.focus({ preventScroll: true })
        return
      }
      if (!['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'].includes(e.key)) return
      const list = items()
      if (!list.length) return
      e.preventDefault()
      const curIdx = list.indexOf(document.activeElement)
      let nextIdx = 0
      if (e.key === 'Home') nextIdx = 0
      else if (e.key === 'End') nextIdx = list.length - 1
      else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') nextIdx = curIdx >= 0 ? (curIdx + 1) % list.length : 0
      else nextIdx = curIdx >= 0 ? (curIdx - 1 + list.length) % list.length : list.length - 1
      list[nextIdx]?.focus()
    }
    const onClickOut = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false) }
    window.addEventListener('keydown', onKey, true)
    document.addEventListener('mousedown', onClickOut)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      document.removeEventListener('mousedown', onClickOut)
    }
  }, [open])

  const swatchMap = dark ? PALETTE_COLORS_DARK : PALETTE_COLORS_LIGHT

  return (
    <div ref={wrapRef} style={{ position: 'relative' }}>
      <button
        ref={triggerRef}
        type="button"
        className="w98-ctrl"
        title="Change palette"
        aria-label="Choose color palette"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => { playClick(); setOpen(o => !o) }}
        style={{ fontSize: '0.72rem', padding: '0 4px', width: '24px', height: '20px' }}
      >🎨</button>
      {open && (
        <div
          ref={menuRef}
          role="menu"
          aria-label="Color palettes"
          style={{
            position: 'absolute', top: '100%', right: 0, zIndex: 200,
            background: 'var(--bg)', border: '2px solid var(--border)',
            boxShadow: '2px 2px 0 var(--shadow)', padding: '6px',
            display: 'flex', flexWrap: 'wrap', gap: '4px', width: '132px',
          }}
        >
          {ALL_PALETTES.map(id => {
            const isLocked = LOCKED_PALETTES.includes(id) && !unlocked.includes(id)
            const [c1, c2] = swatchMap[id] || ['#888', '#aaa']
            return (
              <button
                key={id}
                type="button"
                role="menuitemradio"
                title={isLocked ? `${id} — 🔒 50★` : id}
                aria-label={isLocked ? `${id} palette locked, 50 coins in shop` : `Select ${id} palette`}
                aria-checked={palette === id}
                disabled={isLocked}
                onClick={() => { if (!isLocked) { setPalette(id); playClick(); setOpen(false) } }}
                style={{
                  width: 22, height: 22,
                  border: palette === id ? '2px solid var(--ink)' : '1px solid var(--border)',
                  background: `linear-gradient(135deg, ${c1} 50%, ${c2} 50%)`,
                  cursor: isLocked ? 'not-allowed' : 'pointer',
                  opacity: isLocked ? 0.4 : 1,
                  padding: 0,
                }}
              />
            )
          })}
        </div>
      )}
    </div>
  )
}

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
          <button type="button" className="w98-btn-ok" onClick={onClose}>OK</button>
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
            <p><strong>FEATURES</strong></p>
            <p>◈ GAMES — Mini-games, Leaderboard &amp; Shop (bottom-right)</p>
            <p>&gt;_ TERM — Interactive terminal (bottom-left)</p>
            <p>_ — Collapse or restore menu bar</p>
            <p>&nbsp;</p>
            <p><strong>CONTACT</strong></p>
            <p>anand.01ntgy@gmail.com</p>
          </div>
        </div>
        <div className="w98-dialog-footer">
          <button type="button" className="w98-btn-ok" onClick={onClose}>OK</button>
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

export default function Nav({ dark, toggleDark, palette, setPalette }) {
  const [menuOpen, setMenuOpen]     = useState(false)
  const [minimized, setMinimized]   = useState(false)
  const [showClose, setShowClose]   = useState(false)
  const [showHelp, setShowHelp]     = useState(false)
  const active = useActiveSection(NAV_IDS)
  const time = useClock()

  // Start paused on mount — Web Audio requires an explicit user gesture
  const [musicOn, setMusicOn] = useState(false)

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) stopAmbient()
      else if (musicOn) startAmbient()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      stopAmbient()
    }
  }, [musicOn])

  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e) => { if (e.key === 'Escape') setMenuOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen])

  const handleMusic = () => {
    playClick()
    const next = !musicOn
    setMusicOn(next)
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
    toggleDark()
  }
  const handleHelp  = () => { playClick(); setShowHelp(true) }
  const handleClose = () => { playGameOver(); setShowClose(true) }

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
              title={dark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-pressed={dark}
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
              <PalettePicker dark={dark} palette={palette} setPalette={setPalette} />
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
