import { useEffect, useRef, useState } from 'react'
import { useModalA11y } from '../hooks/useModalA11y'
import { playClick, playSuccess } from '../utils/sound'
import { storageGet, storageGetJSON, storageSetJSON } from '../utils/storage'

const KEY = 'guestbook'
const MAX = 20

function loadEntries() {
  return storageGetJSON(KEY, [], Array.isArray).filter(
    e => e && typeof e === 'object' && typeof e.name === 'string' && typeof e.msg === 'string'
  )
}

export default function Guestbook({ onClose }) {
  const modalRef = useRef(null)
  useModalA11y(modalRef, onClose)

  const [entries, setEntries] = useState(loadEntries)
  const [name, setName] = useState('')
  const [msg, setMsg] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const timerRef = useRef(null)

  useEffect(() => () => clearTimeout(timerRef.current), [])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!name.trim() || !msg.trim()) return
    const entry = {
      name: name.trim().slice(0, 20),
      msg: msg.trim().slice(0, 80),
      date: new Date().toLocaleDateString(),
      vip: storageGet('guestbook-vip') === '1',
    }
    const next = [...entries, entry].slice(-MAX)
    setEntries(next)
    storageSetJSON(KEY, next)
    setName('')
    setMsg('')
    setSubmitted(true)
    playSuccess()
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setSubmitted(false), 2000)
  }

  return (
    <div className="snake-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div
        ref={modalRef}
        className="snake-modal guestbook-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="guestbook-title"
        tabIndex={-1}
      >
        <div className="snake-header">
          <span id="guestbook-title" className="snake-title">✉ GUESTBOOK</span>
          <button type="button" className="snake-close" onClick={onClose} aria-label="Close guestbook">✕</button>
        </div>
        <div className="guestbook-body">
          <form className="guestbook-form" onSubmit={handleSubmit}>
            <label htmlFor="gb-name" className="sr-only">Your name</label>
            <input
              id="gb-name"
              className="guestbook-input"
              placeholder="YOUR NAME (max 20)"
              maxLength={20}
              value={name}
              onChange={e => setName(e.target.value)}
            />
            <label htmlFor="gb-msg" className="sr-only">Your message</label>
            <textarea
              id="gb-msg"
              className="guestbook-input guestbook-textarea"
              placeholder="LEAVE A MESSAGE (max 80 chars)"
              maxLength={80}
              rows={2}
              value={msg}
              onChange={e => setMsg(e.target.value)}
            />
            <button type="submit" className="w98-btn-ok guestbook-submit" onClick={playClick}>
              {submitted ? '★ SIGNED!' : 'SIGN'}
            </button>
          </form>
          <div className="guestbook-entries">
            {entries.length === 0 && <p className="guestbook-empty">No entries yet. Be the first!</p>}
            {[...entries].reverse().map((e, i) => (
              <div key={i} className="guestbook-note">
                <span className="guestbook-note-name">{e.vip ? '★VIP ' : ''}{e.name}</span>
                <span className="guestbook-note-date">{e.date}</span>
                <p className="guestbook-note-msg">{e.msg}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
