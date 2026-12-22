import { useEffect, useRef, useState } from 'react'
import { useModalA11y } from '../hooks/useModalA11y'
import { useTheme } from '../theme/ThemeContext'
import { getCoins } from '../utils/coins'
import { storageGet, storageGetJSON } from '../utils/storage'
import { executeTerminalCommand, TERMINAL_COMMAND_NAMES } from './terminalCommands'
import { VFS_HOME, completePath, formatPromptPath } from '../os/vfs'

export default function Terminal({ onClose, onLaunchApp }) {
  const modalRef = useRef(null)
  useModalA11y(modalRef, onClose, { lockScroll: false })
  const themeApi = useTheme()

  const [lines, setLines] = useState([
    { text: 'ANAND_OS TERMINAL v2.1 — type "help" (try ls -a, tree, cat about.txt, theme, sky)', cls: 'c1' },
  ])
  const [cwd, setCwd] = useState(VFS_HOME)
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
    const trimmed = cmd.trim()
    if (!trimmed) return
    setHistory(h => [trimmed, ...h])
    setHistIdx(-1)
    const promptPath = formatPromptPath(cwd)
    const echo = { text: `${promptPath}$ ${trimmed}`, cls: 'cmd' }
    const result = executeTerminalCommand(trimmed, themeApi, {
      getCoins,
      getScore: (key) => storageGet(key),
      getSeenAchievements: () => storageGetJSON('seen-achievements', [], Array.isArray),
      getCwd: () => cwd,
      setCwd,
    })
    if (result === '__EXIT__') { onClose(); return }
    if (result === '__CLEAR__') { setLines([]); return }
    if (typeof result === 'string' && result.startsWith('__LAUNCH__:')) {
      const app = result.slice('__LAUNCH__:'.length)
      onLaunchApp?.(app)
      setLines(l => [...l, echo, { text: `Launched ${app.toUpperCase()}.`, cls: 'ok' }])
      return
    }
    if (typeof result === 'string' && result.startsWith('__OPEN__:')) {
      const href = result.slice('__OPEN__:'.length)
      if (href.startsWith('#')) {
        document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' })
        setLines(l => [...l, echo, { text: `Jumped to ${href}`, cls: 'ok' }])
      } else {
        window.open(href, '_blank', 'noopener,noreferrer')
        setLines(l => [...l, echo, { text: `Opened ${href}`, cls: 'ok' }])
      }
      return
    }
    setLines(l => [...l, echo, ...result])
  }

  const onKey = (e) => {
    if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault()
      const parts = input.split(/\s+/)
      if (parts.length <= 1) {
        const needle = (parts[0] || '').toLowerCase()
        const matches = TERMINAL_COMMAND_NAMES.filter(c => c.startsWith(needle))
        if (matches.length === 1) setInput(`${matches[0]} `)
        else if (matches.length > 1) {
          setLines(l => [...l, { text: matches.join('  '), cls: 'muted' }])
        }
      } else {
        const partial = parts[parts.length - 1]
        const matches = completePath(cwd, partial)
        if (matches.length === 1) {
          parts[parts.length - 1] = matches[0]
          setInput(parts.join(' '))
        } else if (matches.length > 1) {
          setLines(l => [...l, { text: matches.join('  '), cls: 'muted' }])
        }
      }
    } else if (e.key === 'Enter') {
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
        <span>ANAND@SF:{formatPromptPath(cwd)}$</span>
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
          data-allow-tab="true"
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
