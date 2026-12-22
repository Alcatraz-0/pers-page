import { useRef } from 'react'
import { useModalA11y } from '../hooks/useModalA11y'
import { playClick } from '../utils/sound'

const SHORTCUTS = [
  { keys: '?',       desc: 'Toggle this keyboard shortcuts sheet' },
  { keys: 'T / `',   desc: 'Toggle interactive Anand_OS Terminal' },
  { keys: 'D',       desc: 'Open Win98 Display Properties studio' },
  { keys: 'O',       desc: 'Launch opt-in Win98 Multi-Window OS Mode' },
  { keys: 'ESC',     desc: 'Close topmost dialog, game, or terminal' },
  { keys: '← / →',   desc: 'Navigate Display Properties tabs & sky stops' },
  { keys: 'TAB',     desc: 'Autocomplete commands & VFS paths in Terminal' },
  { keys: '↑ / ↓',   desc: 'Recall command history in Terminal' },
  { keys: 'KONAMI',  desc: '↑↑↓↓←→←→BA anywhere for +50★ coins' },
]

export default function ShortcutOverlay({ onClose, onOpenTerminal, onOpenDisplay }) {
  const modalRef = useRef(null)
  useModalA11y(modalRef, onClose)

  return (
    <div className="w98-dialog-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
      <div
        ref={modalRef}
        className="w98-dialog shortcut-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcut-title"
        tabIndex={-1}
      >
        <div className="w98-dialog-titlebar">
          <span className="w98-dialog-icon" aria-hidden="true">⌨</span>
          <span id="shortcut-title" className="w98-dialog-title">Keyboard Shortcuts — Anand_OS</span>
          <button
            type="button"
            className="w98-ctrl w98-close-sm"
            onClick={onClose}
            aria-label="Close Keyboard Shortcuts"
          >✕</button>
        </div>

        <div className="w98-dialog-body shortcut-body">
          <p className="shortcut-intro">
            Navigate the portfolio, terminal VFS, and theme studio without touching the mouse.
          </p>
          <ul className="shortcut-list">
            {SHORTCUTS.map(s => (
              <li key={s.keys} className="shortcut-row">
                <kbd className="shortcut-kbd">{s.keys}</kbd>
                <span className="shortcut-desc">{s.desc}</span>
              </li>
            ))}
          </ul>
          <div className="shortcut-quick-actions">
            <button
              type="button"
              className="dp-btn"
              onClick={() => { playClick(); onClose(); onOpenTerminal?.() }}
            >
              &gt;_ OPEN TERMINAL
            </button>
            <button
              type="button"
              className="dp-btn"
              onClick={() => { playClick(); onClose(); onOpenDisplay?.() }}
            >
              🎨 DISPLAY PROPERTIES
            </button>
          </div>
        </div>

        <div className="w98-dialog-footer">
          <button type="button" className="w98-btn-ok" data-modal-initial onClick={onClose}>
            CLOSE
          </button>
        </div>
      </div>
    </div>
  )
}
