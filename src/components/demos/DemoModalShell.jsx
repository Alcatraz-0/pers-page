import { useRef } from 'react'
import { useModalA11y } from '../../hooks/useModalA11y'

export default function DemoModalShell({ title, subtitle, badge, onClose, children }) {
  const modalRef = useRef(null)
  useModalA11y(modalRef, onClose)

  return (
    <div className="w98-dialog-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
      <div
        ref={modalRef}
        className="w98-dialog demo-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="demo-dialog-title"
        tabIndex={-1}
      >
        <div className="w98-dialog-titlebar">
          <span className="w98-dialog-icon" aria-hidden="true">⚙</span>
          <span id="demo-dialog-title" className="w98-dialog-title">{title}</span>
          <button
            type="button"
            className="w98-ctrl w98-close-sm"
            onClick={onClose}
            aria-label={`Close ${title}`}
          >✕</button>
        </div>

        <div className="w98-dialog-body demo-body">
          <div className="demo-header">
            {badge && <span className="demo-badge">{badge}</span>}
            {subtitle && <p className="demo-subtitle">{subtitle}</p>}
          </div>
          {children}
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
