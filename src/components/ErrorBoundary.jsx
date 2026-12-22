import { Component, useRef } from 'react'
import { useModalA11y } from '../hooks/useModalA11y'

function ModalErrorDialog({ onReset }) {
  const modalRef = useRef(null)
  useModalA11y(modalRef, onReset)

  return (
    <div className="snake-overlay" onClick={e => e.target === e.currentTarget && onReset()}>
      <div
        ref={modalRef}
        className="w98-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="module-error-title"
        tabIndex={-1}
      >
        <div className="w98-dialog-titlebar">
          <span className="w98-dialog-icon" aria-hidden="true">⚠</span>
          <span id="module-error-title" className="w98-dialog-title">Module Error</span>
          <button type="button" className="w98-ctrl w98-close-sm" onClick={onReset} aria-label="Close error dialog">✕</button>
        </div>
        <div className="w98-dialog-body">
          <div className="w98-dialog-text">
            <p>Something went wrong loading this widget.</p>
            <p className="w98-dialog-sub">The rest of the portfolio is unaffected.</p>
          </div>
        </div>
        <div className="w98-dialog-footer">
          <button type="button" className="w98-btn-ok" data-modal-initial onClick={onReset}>CLOSE</button>
        </div>
      </div>
    </div>
  )
}

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error, info) {
    if (typeof console !== 'undefined' && console.error) {
      console.error('Portfolio ErrorBoundary caught an error:', error, info)
    }
  }

  handleReset = () => {
    this.setState({ hasError: false })
    this.props.onReset?.()
  }

  render() {
    if (this.state.hasError) {
      if (this.props.variant === 'modal') {
        return <ModalErrorDialog onReset={this.handleReset} />
      }
      return (
        <div
          role="alert"
          style={{
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '2rem',
            background: 'var(--bg, #111010)',
            color: 'var(--ink, #f5f0e8)',
            fontFamily: '"DM Sans", system-ui, sans-serif',
            textAlign: 'center',
            gap: '1rem',
          }}
        >
          <h1 style={{ fontFamily: '"Press Start 2P", monospace', fontSize: '1rem', color: 'var(--c1, #2dd4bf)' }}>
            SYSTEM ERROR — RECOVERABLE
          </h1>
          <p style={{ maxWidth: '480px', lineHeight: 1.6, color: 'var(--muted, #d6d3cd)' }}>
            Something unexpected happened while rendering this page. Reloading usually clears it right up.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              fontFamily: '"Press Start 2P", monospace',
              fontSize: '0.7rem',
              padding: '0.75rem 1.25rem',
              background: 'var(--c1, #14b8a6)',
              color: 'var(--on-c1, #0b0a09)',
              border: '2px solid var(--ink, #f5f0e8)',
              cursor: 'pointer',
            }}
          >
            RELOAD PAGE
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
