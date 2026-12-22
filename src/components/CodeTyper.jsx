import { useState, useEffect, useRef, useCallback } from 'react'
import { useModalA11y } from '../hooks/useModalA11y'
import { addCoins } from '../utils/coins'
import { playSuccess, playGameOver, playBlip, playClick } from '../utils/sound'
import { storageGet, storageGetNumber, storageSet } from '../utils/storage'
import { getUtcDayKey, pickDailyIndex } from '../utils/dailySeed'

const SNIPPETS = [
  { lang: 'PYTHON', code: `def fibonacci(n):\n    a, b = 0, 1\n    for _ in range(n):\n        yield a\n        a, b = b, a + b` },
  { lang: 'JAVASCRIPT', code: `const debounce = (fn, delay) => {\n  let timer\n  return (...args) => {\n    clearTimeout(timer)\n    timer = setTimeout(() => fn(...args), delay)\n  }\n}` },
  { lang: 'SQL', code: `SELECT u.name, COUNT(o.id) AS orders\nFROM users u\nLEFT JOIN orders o ON u.id = o.user_id\nGROUP BY u.name\nHAVING orders > 5;` },
  { lang: 'BASH', code: `#!/bin/bash\nfor file in *.log; do\n  echo "Processing: $file"\n  gzip "$file"\ndone` },
  { lang: 'PYTHON', code: `import asyncio\n\nasync def fetch_all(urls):\n    tasks = [fetch(url) for url in urls]\n    return await asyncio.gather(*tasks)` },
  { lang: 'JAVASCRIPT', code: `async function retry(fn, n = 3) {\n  for (let i = 0; i < n; i++) {\n    try { return await fn() }\n    catch (e) { if (i === n - 1) throw e }\n  }\n}` },
]

export default function CodeTyper({ onClose }) {
  const modalRef = useRef(null)
  useModalA11y(modalRef, onClose)

  const [mode, setMode] = useState('classic') // 'classic' | 'daily'
  const [idx, setIdx] = useState(() => Math.floor(Math.random() * SNIPPETS.length))
  const [typed, setTyped] = useState('')
  const [timeLeft, setTimeLeft] = useState(30)
  const [status, setStatus] = useState('idle') // idle | playing | won | lost
  const [wpm, setWpm] = useState(0)
  const [dailyBonusHit, setDailyBonusHit] = useState(false)
  const dayKey = getUtcDayKey()
  const dailyDone = storageGet(`ctyper-daily-${dayKey}`) === '1'
  const coinsEarned = Math.max(1, Math.min(25, Math.floor(wpm / 10))) + (dailyBonusHit ? 30 : 0)
  const inputRef = useRef(null)
  const startRef = useRef(null)
  const activeIdx = mode === 'daily' ? pickDailyIndex(SNIPPETS.length) : idx
  const snippet = SNIPPETS[activeIdx]

  const start = useCallback(() => {
    setTyped('')
    setTimeLeft(30)
    setWpm(0)
    setDailyBonusHit(false)
    startRef.current = Date.now()
    setStatus('playing')
  }, [])

  // Focus textarea once mounted in playing state
  useEffect(() => {
    if (status === 'playing') {
      inputRef.current?.focus()
    }
  }, [status])

  // Pure countdown timer — no side effects inside state updater
  useEffect(() => {
    if (status !== 'playing') return
    const id = setInterval(() => {
      setTimeLeft(t => (t > 0 ? t - 1 : 0))
    }, 1000)
    return () => clearInterval(id)
  }, [status])

  // Transition to lost cleanly when timer hits 0
  useEffect(() => {
    if (status === 'playing' && timeLeft === 0) {
      setStatus('lost')
      playGameOver()
    }
  }, [status, timeLeft])

  const finishIfComplete = (val) => {
    if (val !== snippet.code) return
    // Clamp minimum elapsed to 3 seconds (0.05 min) so WPM/coins can never be Infinity
    const elapsedMin = Math.max(0.05, (Date.now() - (startRef.current || Date.now())) / 60000)
    const calcWpm = Math.round((snippet.code.length / 5) / elapsedMin)
    setWpm(calcWpm)
    const prevBest = storageGetNumber('ctyper-best', 0, { min: 0 })
    if (calcWpm > prevBest) storageSet('ctyper-best', calcWpm)
    let bonus = 0
    if (mode === 'daily' && storageGet(`ctyper-daily-${dayKey}`) !== '1') {
      storageSet(`ctyper-daily-${dayKey}`, '1')
      bonus = 30
      setDailyBonusHit(true)
    }
    setStatus('won')
    addCoins(Math.max(1, Math.min(25, Math.floor(calcWpm / 10))) + bonus)
    playSuccess()
  }

  const handleChange = (e) => {
    if (status !== 'playing') return
    const val = e.target.value
    if (val.length > typed.length) playBlip(660)
    setTyped(val)
    finishIfComplete(val)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault()
      const el = e.currentTarget
      const currentVal = el.value
      const startPos = el.selectionStart
      const endPos = el.selectionEnd
      const indent = snippet.lang === 'PYTHON' ? '    ' : '  '
      const nextVal = currentVal.slice(0, startPos) + indent + currentVal.slice(endPos)
      setTyped(nextVal)
      playBlip(660)
      requestAnimationFrame(() => {
        if (inputRef.current) {
          inputRef.current.selectionStart = startPos + indent.length
          inputRef.current.selectionEnd = startPos + indent.length
        }
      })
      finishIfComplete(nextVal)
    }
  }

  const retrySame = () => start()
  const nextSnippet = () => {
    setIdx(i => (i + 1) % SNIPPETS.length)
    setTyped('')
    setTimeLeft(30)
    setWpm(0)
    setStatus('idle')
  }

  const chars = snippet.code.split('').map((ch, i) => {
    let color = 'var(--muted)'
    if (i < typed.length) color = typed[i] === ch ? 'var(--status-ok)' : 'var(--status-err)'
    return <span key={i} style={{ color, whiteSpace: 'pre' }}>{ch}</span>
  })

  return (
    <div className="snake-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div
        ref={modalRef}
        className="snake-modal ctyper-modal arcade-surface"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ctyper-title"
        tabIndex={-1}
      >
        <div className="snake-header">
          <span id="ctyper-title" className="snake-title">⌨ CODE TYPER</span>
          <span className="snake-scores">
            {status === 'playing' ? `⏱${timeLeft}s` : status === 'won' ? `${wpm} WPM` : 'READY'}
          </span>
          <button type="button" className="snake-close" onClick={onClose} aria-label="Close code typer">✕</button>
        </div>
        <div className="ctyper-body">
          <div className="ctyper-mode-row">
            <span className="ctyper-lang">{snippet.lang}{mode === 'daily' ? ` · DAILY (${dayKey})` : ''}</span>
            <div className="dp-seg-group" role="group" aria-label="Code Typer mode">
              <button
                type="button"
                className={`dp-btn${mode === 'classic' ? ' dp-btn-on' : ''}`}
                aria-pressed={mode === 'classic'}
                onClick={() => { playClick(); setMode('classic'); setStatus('idle'); setTyped('') }}
              >CLASSIC</button>
              <button
                type="button"
                className={`dp-btn${mode === 'daily' ? ' dp-btn-on' : ''}`}
                aria-pressed={mode === 'daily'}
                onClick={() => { playClick(); setMode('daily'); setStatus('idle'); setTyped('') }}
              >{dailyDone ? '✓ DAILY' : '★ DAILY +30★'}</button>
            </div>
          </div>
          <div className="ctyper-code">{chars}</div>
          {status === 'idle' && (
            <button type="button" className="w98-btn-ok" onClick={start}>START</button>
          )}
          {status === 'playing' && (
            <>
              <label htmlFor="ctyper-input" className="sr-only">Type the code snippet above</label>
              <textarea
                id="ctyper-input"
                ref={inputRef}
                className="ctyper-input"
                data-allow-tab="true"
                value={typed}
                onChange={handleChange}
                onKeyDown={handleKeyDown}
                onPaste={e => e.preventDefault()}
                onDrop={e => e.preventDefault()}
                rows={4}
                spellCheck={false}
                autoCorrect="off"
                autoCapitalize="off"
                placeholder="Type the code above (Tab inserts indent)..."
              />
            </>
          )}
          {status === 'won' && (
            <div className="ctyper-result">
              <p>★ {wpm} WPM · +{coinsEarned} COINS</p>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button type="button" className="w98-btn-ok" onClick={nextSnippet}>NEXT</button>
                <button type="button" className="w98-btn-ok" onClick={retrySame}>RETRY</button>
              </div>
            </div>
          )}
          {status === 'lost' && (
            <div className="ctyper-result">
              <p>TIME UP!</p>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button type="button" className="w98-btn-ok" onClick={retrySame}>RETRY</button>
                <button type="button" className="w98-btn-ok" onClick={nextSnippet}>NEXT</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
