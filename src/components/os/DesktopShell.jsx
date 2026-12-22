import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { useModalA11y } from '../../hooks/useModalA11y'
import { createInitialWindowState, windowReducer } from '../../os/windowReducer'
import Win98Window from './Win98Window'
import FileExplorer from './FileExplorer'
import './os-shell.css'

function useTaskbarClock() {
  const fmt = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  const [time, setTime] = useState(fmt)
  useEffect(() => {
    const id = setInterval(() => {
      setTime(prev => {
        const next = fmt()
        return next === prev ? prev : next
      })
    }, 30_000)
    return () => clearInterval(id)
  }, [])
  return time
}

function getViewportBounds() {
  if (typeof window === 'undefined') return { vw: 1280, vh: 800 }
  return { vw: window.innerWidth, vh: window.innerHeight }
}

function createInitialDesktopState() {
  const bounds = getViewportBounds()
  const w = Math.min(720, Math.max(320, bounds.vw - 180))
  const h = Math.min(460, Math.max(300, bounds.vh - 110))
  return createInitialWindowState([
    {
      id: 'my-computer',
      app: 'explorer',
      title: 'My Computer — ~',
      x: Math.min(148, Math.max(12, Math.floor((bounds.vw - w) / 2))),
      y: 28,
      w,
      h,
      props: { initialPath: '~', initialFile: 'about.txt' },
      bounds,
    },
  ])
}

export default function DesktopShell({
  onClose,
  onOpenTerminal,
  onOpenDisplay,
  onLaunchDemo,
}) {
  const shellRef = useRef(null)
  const startMenuRef = useRef(null)
  const startBtnRef = useRef(null)
  const [state, dispatch] = useReducer(windowReducer, undefined, createInitialDesktopState)
  const [startOpen, setStartOpen] = useState(false)
  const clock = useTaskbarClock()

  const handleEscape = useCallback(() => {
    if (startOpen) {
      setStartOpen(false)
      return
    }
    onClose?.()
  }, [startOpen, onClose])

  useModalA11y(shellRef, handleEscape)

  // Close Start menu when clicking outside
  useEffect(() => {
    if (!startOpen) return
    const onPointerDown = (e) => {
      if (
        startMenuRef.current?.contains(e.target) ||
        startBtnRef.current?.contains(e.target)
      ) {
        return
      }
      setStartOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [startOpen])

  const openExplorer = useCallback((id, title, initialPath, initialFile = null) => {
    setStartOpen(false)
    const bounds = getViewportBounds()
    const w = Math.min(720, Math.max(320, bounds.vw - 180))
    const h = Math.min(460, Math.max(300, bounds.vh - 110))
    dispatch({
      type: 'OPEN',
      id,
      app: 'explorer',
      title,
      w,
      h,
      props: { initialPath, initialFile },
      bounds,
    })
  }, [])

  const handleNavigateHref = useCallback((href) => {
    onClose?.()
    if (href?.startsWith('#') && typeof document !== 'undefined') {
      requestAnimationFrame(() => {
        const target = document.querySelector(href)
        target?.scrollIntoView?.({ behavior: 'smooth' })
      })
    }
  }, [onClose])

  const handleMove = useCallback((id, x, y, bounds) => {
    dispatch({ type: 'MOVE', id, x, y, bounds })
  }, [])

  const handleFocus = useCallback((id) => {
    dispatch({ type: 'FOCUS', id })
  }, [])

  const handleMinimize = useCallback((id) => {
    dispatch({ type: 'MINIMIZE', id })
  }, [])

  const handleCloseWindow = useCallback((id) => {
    dispatch({ type: 'CLOSE', id })
  }, [])

  const handleTaskbarWinClick = useCallback((win) => {
    setStartOpen(false)
    if (win.minimized) {
      dispatch({ type: 'RESTORE', id: win.id })
    } else if (state.activeId === win.id) {
      dispatch({ type: 'MINIMIZE', id: win.id })
    } else {
      dispatch({ type: 'FOCUS', id: win.id })
    }
  }, [state.activeId])

  const triggerExternal = useCallback((fn) => {
    setStartOpen(false)
    fn?.()
  }, [])

  const shortcuts = [
    {
      id: 'sc-computer',
      icon: '💻',
      label: 'My Computer',
      action: () => openExplorer('my-computer', 'My Computer — ~', '~', 'about.txt'),
    },
    {
      id: 'sc-projects',
      icon: '📁',
      label: 'Projects',
      action: () => openExplorer('explorer-projects', 'Projects — ~/projects', '~/projects'),
    },
    {
      id: 'sc-research',
      icon: '🔬',
      label: 'Research',
      action: () => openExplorer('explorer-research', 'Research — ~/research', '~/research'),
    },
    {
      id: 'sc-resume',
      icon: '📄',
      label: 'Resume.pdf',
      action: () => openExplorer('explorer-resume', 'Resume — ~/resume.txt', '~', 'resume.txt'),
    },
    {
      id: 'sc-oplexa',
      icon: '⚡',
      label: 'Oplexa Router',
      action: () => triggerExternal(() => onLaunchDemo?.('oplexa')),
    },
    {
      id: 'sc-sampl',
      icon: '⚛',
      label: 'SAMPL QST',
      action: () => triggerExternal(() => onLaunchDemo?.('sampl')),
    },
    {
      id: 'sc-terminal',
      icon: '>_',
      label: 'Terminal',
      action: () => triggerExternal(onOpenTerminal),
    },
    {
      id: 'sc-display',
      icon: '🎨',
      label: 'Display',
      action: () => triggerExternal(onOpenDisplay),
    },
  ]

  return (
    <div
      ref={shellRef}
      className="os-desktop-shell"
      role="dialog"
      aria-modal="true"
      aria-label="AnandOS 98 Desktop"
      tabIndex={-1}
    >
      <div className="os-desktop-stage" onMouseDown={() => setStartOpen(false)}>
        <nav className="os-icon-grid" aria-label="Desktop shortcuts">
          {shortcuts.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              className="os-desktop-icon"
              data-modal-initial={idx === 0 ? '' : undefined}
              onClick={item.action}
            >
              <span className="os-desktop-icon-glyph" aria-hidden="true">{item.icon}</span>
              <span className="os-desktop-icon-label">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="os-window-layer">
          {state.windows.map((win) => (
            <Win98Window
              key={win.id}
              win={win}
              isActive={state.activeId === win.id && !win.minimized}
              icon={win.id === 'my-computer' ? '💻' : win.id === 'explorer-resume' ? '📄' : '📁'}
              onFocus={handleFocus}
              onMinimize={handleMinimize}
              onClose={handleCloseWindow}
              onMove={handleMove}
            >
              {win.app === 'explorer' && (
                <FileExplorer
                  initialPath={win.props?.initialPath || '~'}
                  initialFile={win.props?.initialFile || null}
                  onNavigateHref={handleNavigateHref}
                />
              )}
            </Win98Window>
          ))}
        </div>
      </div>

      {startOpen && (
        <div
          ref={startMenuRef}
          className="os-start-menu"
          role="menu"
          aria-label="Start Menu"
        >
          <div className="os-start-rail" aria-hidden="true">
            <span className="os-start-rail-text">ANAND 98</span>
          </div>
          <div className="os-start-items">
            {shortcuts.map((item) => (
              <button
                key={item.id}
                type="button"
                role="menuitem"
                className="os-start-item"
                onClick={item.action}
              >
                <span className="os-start-item-icon" aria-hidden="true">{item.icon}</span>
                <span>{item.label}</span>
              </button>
            ))}
            <hr className="os-start-sep" />
            <button
              type="button"
              role="menuitem"
              className="os-start-item"
              onClick={() => {
                setStartOpen(false)
                dispatch({ type: 'CLOSE_ALL' })
              }}
            >
              <span className="os-start-item-icon" aria-hidden="true">🗗</span>
              <span>Close All Windows</span>
            </button>
            <button
              type="button"
              role="menuitem"
              className="os-start-item"
              onClick={() => {
                setStartOpen(false)
                onClose?.()
              }}
            >
              <span className="os-start-item-icon" aria-hidden="true">✕</span>
              <span>Exit OS Mode</span>
            </button>
          </div>
        </div>
      )}

      <footer className="os-taskbar" aria-label="Taskbar">
        <button
          ref={startBtnRef}
          type="button"
          className={`os-start-btn${startOpen ? ' os-start-btn--open' : ''}`}
          aria-expanded={startOpen}
          aria-haspopup="menu"
          onClick={() => setStartOpen(o => !o)}
        >
          <span aria-hidden="true">⊞</span>
          <span>Start</span>
        </button>

        <div className="os-taskbar-sep" aria-hidden="true" />

        <div className="os-taskbar-windows" role="group" aria-label="Open windows">
          {state.windows.map((win) => {
            const active = state.activeId === win.id && !win.minimized
            return (
              <button
                key={win.id}
                type="button"
                className={`os-taskbar-win${active ? ' os-taskbar-win--active' : ''}`}
                aria-pressed={active}
                onClick={() => handleTaskbarWinClick(win)}
                title={win.title}
              >
                <span className="os-taskbar-win-dot" aria-hidden="true">
                  {win.minimized ? '▭' : '▣'}
                </span>
                <span className="os-taskbar-win-title">{win.title}</span>
              </button>
            )
          })}
        </div>

        <div className="os-taskbar-tray">
          <span className="os-taskbar-clock" aria-label="Current time">{clock}</span>
          <button
            type="button"
            className="os-exit-btn"
            onClick={onClose}
            aria-label="Exit OS Mode and return to portfolio"
          >
            ✕ EXIT OS
          </button>
        </div>
      </footer>
    </div>
  )
}
