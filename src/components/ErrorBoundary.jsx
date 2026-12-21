import { Component } from 'react'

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

  render() {
    if (this.state.hasError) {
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
            background: '#111010',
            color: '#f5f0e8',
            fontFamily: '"DM Sans", system-ui, sans-serif',
            textAlign: 'center',
            gap: '1rem',
          }}
        >
          <h1 style={{ fontFamily: '"Press Start 2P", monospace', fontSize: '1rem', color: '#2dd4bf' }}>
            SYSTEM ERROR — RECOVERABLE
          </h1>
          <p style={{ maxWidth: '480px', lineHeight: 1.6, color: '#d6d3cd' }}>
            Something unexpected happened while rendering this page. Reloading usually clears it right up.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              fontFamily: '"Press Start 2P", monospace',
              fontSize: '0.7rem',
              padding: '0.75rem 1.25rem',
              background: '#14b8a6',
              color: '#0b0a09',
              border: '2px solid #f5f0e8',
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
