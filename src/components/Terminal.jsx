import { useEffect, useRef, useState } from 'react'
import { useModalA11y } from '../hooks/useModalA11y'
import { PROJECTS, RESEARCH, SKILL_GROUPS, CONTACT_ITEMS } from '../data/index'
import { getCoins } from '../utils/coins'
import { storageGet, storageGetJSON } from '../utils/storage'

const TIPS = [
  'Try the Konami code (↑↑↓↓←→←→BA) for 50 free coins!',
  'Click the cat in the footer for 5 coins.',
  'The RPG shop lets you spend coins on permanent upgrades.',
  'Unlock palettes in ☆ SHOP — synthwave costs 50 coins.',
  'Scroll to 100% XP in the bottom bar to see the HIRE ME prompt.',
  'Press ESC to close any game.',
  "Try 'help' to see all commands.",
  'The library backdrop in Research section uses 18 pixel sprites.',
]

const ACHIEVEMENTS = [
  { id: 'projects',        label: 'CODE ARCHAEOLOGIST — Unearthed 8 projects' },
  { id: 'skills',          label: 'SKILL TREE MAXED — Full stack detected' },
  { id: 'research',        label: 'SCHOLAR DETECTED — Research papers found' },
  { id: 'resume',          label: 'LORE UNLOCKED — Full timeline explored' },
  { id: 'contact',         label: 'FINAL BOSS REACHED — You made it to the end!' },
  { id: 'penny-collector', label: 'PENNY COLLECTOR — 25 coins earned' },
  { id: 'coin-hoarder',    label: 'COIN HOARDER — 100 coins stashed' },
  { id: 'coin-king',       label: "COIN KING — 300 coins — you're filthy rich" },
  { id: 'snake-charmer',   label: 'SNAKE CHARMER — Score > 5 in Snake' },
  { id: 'grid-master',     label: 'GRID MASTER — Reached the 2048 tile!' },
  { id: 'bug-slayer',      label: 'BUG SLAYER — 10 bugs squashed total!' },
]

function skillBar(pct) {
  const filled = Math.round(pct / 10)
  return '█'.repeat(filled) + '░'.repeat(10 - filled)
}

const COMMANDS = {
  help: () => [
    { text: 'AVAILABLE COMMANDS:', cls: 'c2' },
    { text: '  about        who is Anand?' },
    { text: '  skills       tech stack breakdown' },
    { text: '  projects     what has been built' },
    { text: '  research     published & ongoing work' },
    { text: '  contact      how to reach me' },
    { text: '  whoami       ??' },
    { text: '  coins        check your coin balance' },
    { text: '  shop         browse the palette shop' },
    { text: '  scores       view game high scores' },
    { text: '  achievements see unlocked achievements' },
    { text: '  tip          get a random tip' },
    { text: '  clear        clear the terminal' },
    { text: '  exit         close this window' },
    { text: '  ...          there may be other commands', cls: 'muted' },
  ],
  about: () => [
    { text: 'ANAND MEENA', cls: 'c1' },
    { text: 'Software Engineer · MS CS @ UIC (GPA 4.0 / 4.0)' },
    { text: 'Ex-Founding SWE @ Oplexa · Ex-SAMPL Lab' },
    { text: 'San Francisco, CA · Cloud · ML · Distributed Systems' },
  ],
  skills: () => {
    const top = SKILL_GROUPS.flatMap(g => g.items)
      .sort((a, b) => b.pct - a.pct)
      .slice(0, 6)
    return [
      { text: 'TOP SKILLS:', cls: 'c2' },
      ...top.map(s => ({
        text: `  [${skillBar(s.pct)}] ${s.name.padEnd(28)} ${s.pct}%`,
        cls: 'ok',
      })),
    ]
  },
  projects: () => [
    { text: `PROJECTS (${PROJECTS.length}):`, cls: 'c2' },
    ...PROJECTS.map(p => ({
      text: `  [${p.id}]  ${p.name}`,
    })),
  ],
  research: () => [
    { text: 'RESEARCH:', cls: 'c2' },
    ...RESEARCH.flatMap(r => [
      { text: `  [${r.status === 'published' ? 'PUBLISHED' : 'IN PREP'}]  ${r.title}`, cls: r.status === 'published' ? 'ok' : '' },
      { text: `             ${r.statusLabel}`, cls: 'muted' },
    ]),
  ],
  contact: () => [
    { text: 'CONTACT:', cls: 'c2' },
    ...CONTACT_ITEMS.map(c => ({
      text: `  ${c.icon.padEnd(4)} ${c.value}`,
    })),
  ],
  whoami: () => [
    { text: 'Checking identity...', cls: 'muted' },
    { text: 'PLAYER ONE', cls: 'c1' },
    { text: 'Clearance: FULL ACCESS', cls: 'ok' },
    { text: 'Status: READY TO HIRE', cls: 'c2' },
  ],
  sudo: () => [{ text: 'Nice try. You cannot sudo rm -rf me.', cls: 'err' }],
  coffee: () => [
    { text: 'Brewing...', cls: 'muted' },
    { text: '  ( (  ', cls: 'c2' },
    { text: "   ) ) ", cls: 'c2' },
    { text: ' .____. ', cls: 'c2' },
    { text: ' |    | ', cls: 'c2' },
    { text: " '----' ", cls: 'c2' },
    { text: 'Coffee ready. +5 focus. -3 sleep.', cls: 'ok' },
  ],
  hack: () => [
    { text: 'Initializing hack sequence...', cls: 'muted' },
    { text: 'Bypassing firewall........... DONE', cls: 'ok' },
    { text: 'Accessing mainframe............. ACCESS DENIED', cls: 'err' },
    { text: "Just kidding. I don't do that.", cls: 'c1' },
    { text: 'Try: skills, projects, research', cls: 'muted' },
  ],
  matrix: () => [
    { text: '01001000 01100101 01101100 01101100 01101111', cls: 'c2' },
    { text: '01010111 01101111 01110010 01101100 01100100', cls: 'c2' },
    { text: 'Decoding...', cls: 'muted' },
    { text: '"Hello World" — still the most powerful program.', cls: 'ok' },
  ],
  ls: () => [
    { text: 'projects/  skills/  research/  contact/', cls: 'c2' },
  ],
  pwd: () => [{ text: '/home/anand/portfolio', cls: 'ok' }],
  date: () => [{ text: new Date().toDateString().toUpperCase(), cls: 'c1' }],
  clear: () => '__CLEAR__',
  exit:  () => '__EXIT__',
  close: () => '__EXIT__',
  coins: () => {
    const bal = getCoins()
    return [
      { text: `★ BALANCE: ${bal} COINS`, cls: 'c1' },
      { text: 'Earn more: Snake (score×2), Quiz (15/new correct), RPG (up to 130), 2048 (1/merge), Breakout (1/brick)...' },
      { text: 'Spend: open ☆ SHOP or ⚔ RPG for items', cls: 'muted' },
    ]
  },
  shop: () => [
    { text: 'PALETTE SHOP:', cls: 'c2' },
    { text: '  synthwave  — 50 ★' },
    { text: '  aurora     — 50 ★' },
    { text: '  ember      — 50 ★' },
    { text: '  neon       — 50 ★' },
    { text: '  teal       — 50 ★' },
    { text: 'UPGRADES:', cls: 'c2' },
    { text: '  Rainbow Cursor — 100 ★' },
    { text: '  VIP Badge      — 25 ★' },
    { text: '> Click ☆ SHOP button (bottom-right) to purchase', cls: 'muted' },
  ],
  scores: () => {
    const get = (key) => storageGet(key)
    const fmt = (val, suffix) => val !== null ? `${val} ${suffix}` : '---'
    return [
      { text: 'HIGH SCORES', cls: 'c2' },
      { text: `  Snake:       ${fmt(get('snake-best'), 'pts')}` },
      { text: `  2048:        ${fmt(get('game2048-best'), 'tile')}` },
      { text: `  Breakout:    ${fmt(get('breakout-best'), 'pts')}` },
      { text: `  Invaders:    ${fmt(get('invaders-best'), 'pts')}` },
      { text: `  Quiz:        ${fmt(get('quiz-best'), '/8 correct')}` },
      { text: `  RPG:         ${fmt(get('rpg-best'), 'coins earned')}` },
      { text: `  Code Typer:  ${fmt(get('ctyper-best'), 'wpm')}` },
      { text: `  Whack-a-Bug: ${fmt(get('wab-best'), 'bugs')}` },
    ]
  },
  achievements: () => {
    const seen = new Set(storageGetJSON('seen-achievements', [], Array.isArray))
    return [
      { text: 'ACHIEVEMENTS', cls: 'c2' },
      ...ACHIEVEMENTS.map(({ id, label }) => {
        const unlocked = seen.has(id)
        return { text: `  [${unlocked ? '✓' : '✗'}] ${label}`, cls: unlocked ? 'ok' : 'muted' }
      }),
    ]
  },
  tip: () => [
    { text: 'TIP:', cls: 'c2' },
    { text: `  ${TIPS[Math.floor(Math.random() * TIPS.length)]}` },
  ],
}

export default function Terminal({ onClose }) {
  const modalRef = useRef(null)
  useModalA11y(modalRef, onClose, { lockScroll: false })

  const [lines, setLines] = useState([
    { text: 'ANAND_OS TERMINAL v1.0 — type "help" to start', cls: 'c1' },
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
    const key = trimmed.split(' ')[0]
    const fn = Object.hasOwn(COMMANDS, trimmed)
      ? COMMANDS[trimmed]
      : Object.hasOwn(COMMANDS, key)
        ? COMMANDS[key]
        : null
    if (!fn) {
      setLines(l => [...l, echo, { text: `command not found: ${trimmed}. try "help"`, cls: 'err' }])
      return
    }
    const result = fn()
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
    <div ref={modalRef} className="terminal-widget" role="dialog" aria-label="Interactive terminal" tabIndex={-1}>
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
