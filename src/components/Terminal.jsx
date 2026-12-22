import { useEffect, useRef, useState } from 'react'
import { useModalA11y } from '../hooks/useModalA11y'
import { useTheme } from '../theme/ThemeContext'
import { getCoins } from '../utils/coins'
import { storageGet, storageGetJSON } from '../utils/storage'
import { executeTerminalCommand } from './terminalCommands'

export default function Terminal({ onClose }) {
  const modalRef = useRef(null)
  useModalA11y(modalRef, onClose, { lockScroll: false })
  const themeApi = useTheme()

  const [lines, setLines] = useState([
    { text: 'ANAND_OS TERMINAL v2.0 — type "help" (try theme, sky, crt)', cls: 'c1' },
  ])
  const [input, setInput] = useState('')
  const [history, setHistory] = useState([])
  const [histIdx, setHistIdx] = useState(-1)
  const outputRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    if (outputRef.current)
      outputRef.current.scrollTop = outputRef.current.scrollHeight
  }, [lines])

  useEffect(() => { inputRef.current?.focus() }, [])

  const run = (cmd) => {
    const trimmed = cmd.trim().toLowerCase()
    if (!trimmed) return
    setHistory(h => [trimmed, ...h])
    setHistIdx(-1)
    const echo = { text: `$ ${trimmed}`, cls: 'cmd' }
    const result = executeTerminalCommand(trimmed, themeApi, {
      getCoins,
      getScore: (key) => storageGet(key),
      getSeenAchievements: () => storageGetJSON('seen-achievements', [], Array.isArray),
    })
    if (result === '__EXIT__') { onClose(); return }
    if (result === '__CLEAR__') { setLines([]); return }
    setLines(l => [...l, echo, ...result])
  }

  const onKey = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
      return
    }
    if (e.key === 'Enter') {
      run(input)
      setInput('')
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      const idx = Math.min(histIdx + 1, history.length - 1)
      setHistIdx(idx)
      setInput(history[idx] || '')
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      const idx = Math.max(histIdx - 1, -1)
      setHistIdx(idx)
      setInput(idx === -1 ? '' : history[idx])
    }
  }

  return (
    <div ref={modalRef} className="terminal-widget arcade-surface" role="dialog" aria-label="Interactive terminal" tabIndex={-1}>
      <div className="terminal-titlebar">
        <span>ANAND@SF:~$</span>
        <button type="button" className="terminal-close" onClick={onClose} aria-label="Close terminal">✕</button>
      </div>
      <div className="terminal-output" ref={outputRef} aria-live="polite">
        {lines.map((line, i) => (
          <span key={i} className={`terminal-line ${line.cls || ''}`}>{line.text}</span>
        ))}
      </div>
      <div className="terminal-input-row">
        <label htmlFor="terminal-cmd" className="sr-only">Terminal command</label>
        <span className="terminal-prompt" aria-hidden="true">$</span>
        <input
          id="terminal-cmd"
          ref={inputRef}
          data-modal-initial
          className="terminal-input"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={onKey}
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="off"
          placeholder="type a command..."
        />
      </div>
    </div>
  )
}
