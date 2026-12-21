import { useState, useEffect, useCallback, useRef } from 'react'
import { useModalA11y } from '../hooks/useModalA11y'
import { addCoins } from '../utils/coins'
import { playSuccess, playGameOver, playEat } from '../utils/sound'
import { storageGetNumber, storageSet } from '../utils/storage'

function newGrid() {
  const g = Array(16).fill(0)
  return addRandom(addRandom(g))
}
function addRandom(grid) {
  const empty = grid.map((v, i) => v === 0 ? i : -1).filter(i => i >= 0)
  if (!empty.length) return grid
  const next = [...grid]
  next[empty[Math.floor(Math.random() * empty.length)]] = Math.random() < 0.9 ? 2 : 4
  return next
}
function slide(row) {
  const filtered = row.filter(v => v !== 0)
  const merged = []
  let score = 0
  let i = 0
  while (i < filtered.length) {
    if (i + 1 < filtered.length && filtered[i] === filtered[i + 1]) {
      const val = filtered[i] * 2
      merged.push(val)
      score += val
      i += 2
    } else {
      merged.push(filtered[i])
      i++
    }
  }
  while (merged.length < 4) merged.push(0)
  return { row: merged, score }
}
function move(grid, dir) {
  let g = [...grid]
  let totalScore = 0
  const rows = [0,1,2,3].map(r => [g[r*4],g[r*4+1],g[r*4+2],g[r*4+3]])
  const cols = [0,1,2,3].map(c => [g[c],g[c+4],g[c+8],g[c+12]])

  if (dir === 'left') {
    rows.forEach((row, r) => {
      const { row: s, score } = slide(row)
      totalScore += score
      s.forEach((v, c) => { g[r*4+c] = v })
    })
  } else if (dir === 'right') {
    rows.forEach((row, r) => {
      const { row: s, score } = slide([...row].reverse())
      totalScore += score
      s.reverse().forEach((v, c) => { g[r*4+c] = v })
    })
  } else if (dir === 'up') {
    cols.forEach((col, c) => {
      const { row: s, score } = slide(col)
      totalScore += score
      s.forEach((v, r) => { g[r*4+c] = v })
    })
  } else if (dir === 'down') {
    cols.forEach((col, c) => {
      const { row: s, score } = slide([...col].reverse())
      totalScore += score
      s.reverse().forEach((v, r) => { g[r*4+c] = v })
    })
  }
  return { grid: g, score: totalScore }
}
function hasWon(grid) { return grid.some(v => v >= 2048) }
function isGameOver(grid) {
  if (grid.some(v => v === 0)) return false
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
    const v = grid[r*4+c]
    if (c < 3 && v === grid[r*4+c+1]) return false
    if (r < 3 && v === grid[(r+1)*4+c]) return false
  }
  return true
}

// WCAG AA >= 5.4:1 verified tile background + text colors
const TILE_STYLES = {
  0:    { bg: '#cdc1b4', fg: '#1a1612' },
  2:    { bg: '#eee4da',     fg: '#1a1612' },
  4:    { bg: '#ede0c8',     fg: '#1a1612' },
  8:    { bg: '#f2b179',     fg: '#1a1612' },
  16:   { bg: '#f59563',     fg: '#1a1612' },
  32:   { bg: '#c0392b',     fg: '#ffffff' },
  64:   { bg: '#a91d1d',     fg: '#ffffff' },
  128:  { bg: '#edcf72',     fg: '#1a1612' },
  256:  { bg: '#edcc61',     fg: '#1a1612' },
  512:  { bg: '#edc850',     fg: '#1a1612' },
  1024: { bg: '#edc53f',     fg: '#1a1612' },
  2048: { bg: '#edc22e',     fg: '#1a1612' },
}

export default function Game2048({ onClose }) {
  const modalRef = useRef(null)
  useModalA11y(modalRef, onClose)

  const [grid, setGrid] = useState(newGrid)
  const gridRef = useRef(grid)
  const [score, setScore] = useState(0)
  const scoreRef = useRef(0)
  const [bestTile, setBestTile] = useState(
    () => storageGetNumber('game2048-best', 0, { min: 0 }) || storageGetNumber('2048-best', 0, { min: 0 })
  )
  const [won, setWon] = useState(false)
  const [keepGoing, setKeepGoing] = useState(false)
  const [over, setOver] = useState(false)

  useEffect(() => { gridRef.current = grid }, [grid])

  const blocked = over || (won && !keepGoing)

  const handleMove = useCallback((dir) => {
    if (blocked) return
    const prev = gridRef.current
    const { grid: next, score: gained } = move(prev, dir)
    const changed = next.some((v, i) => v !== prev[i])
    if (!changed) return
    const withNew = addRandom(next)
    gridRef.current = withNew
    setGrid(withNew)
    const maxTile = Math.max(...withNew)
    const prevBest = storageGetNumber('game2048-best', 0, { min: 0 }) || storageGetNumber('2048-best', 0, { min: 0 })
    if (maxTile > prevBest) {
      storageSet('game2048-best', maxTile)
      setBestTile(maxTile)
    }
    if (gained > 0) {
      playEat()
      addCoins(1)
      scoreRef.current += gained
      setScore(scoreRef.current)
    }
    if (hasWon(withNew) && !won) {
      setWon(true)
      addCoins(25)
      playSuccess()
      window.dispatchEvent(new CustomEvent('achievement', {
        detail: { id: 'grid-master', title: 'GRID MASTER', desc: 'Reached the 2048 tile!' }
      }))
    }
    if (isGameOver(withNew)) {
      setOver(true)
      playGameOver()
    }
  }, [blocked, won])

  useEffect(() => {
    const onKey = (e) => {
      const map = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }
      if (map[e.key]) { e.preventDefault(); handleMove(map[e.key]) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [handleMove])

  // Touch swipe — one direction per gesture (start -> end), with touchcancel & length guards
  const boardRef = useRef(null)
  useEffect(() => {
    const el = boardRef.current
    if (!el) return
    const MIN = 30
    let sx = 0, sy = 0, active = false
    const onStart = (e) => {
      if (!e.touches.length) return
      const t = e.touches[0]
      sx = t.clientX; sy = t.clientY; active = true
    }
    const onMove = (e) => { if (active) e.preventDefault() }
    const onEnd = (e) => {
      if (!active) return
      active = false
      if (!e.changedTouches.length) return
      const t = e.changedTouches[0]
      const dx = t.clientX - sx, dy = t.clientY - sy
      if (Math.abs(dx) < MIN && Math.abs(dy) < MIN) return
      if (Math.abs(dx) > Math.abs(dy)) handleMove(dx > 0 ? 'right' : 'left')
      else                              handleMove(dy > 0 ? 'down'  : 'up')
    }
    const onCancel = () => { active = false }
    el.addEventListener('touchstart',  onStart,  { passive: true })
    el.addEventListener('touchmove',   onMove,   { passive: false })
    el.addEventListener('touchend',    onEnd,    { passive: true })
    el.addEventListener('touchcancel', onCancel, { passive: true })
    return () => {
      el.removeEventListener('touchstart',  onStart)
      el.removeEventListener('touchmove',   onMove)
      el.removeEventListener('touchend',    onEnd)
      el.removeEventListener('touchcancel', onCancel)
    }
  }, [handleMove])

  const reset = () => {
    const fresh = newGrid()
    gridRef.current = fresh
    scoreRef.current = 0
    setGrid(fresh); setScore(0); setWon(false); setKeepGoing(false); setOver(false)
  }

  return (
    <div className="snake-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div
        ref={modalRef}
        className="snake-modal game2048-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="game2048-title"
        tabIndex={-1}
      >
        <div className="snake-header">
          <span id="game2048-title" className="snake-title">◈ 2048</span>
          <span className="snake-scores">SCORE: {score} · BEST TILE: {bestTile}</span>
          <button type="button" className="snake-close" onClick={onClose} aria-label="Close 2048">✕</button>
        </div>
        <div className="game2048-body">
          {blocked && (
            <div className="game2048-overlay-msg">
              <p>{over ? 'GAME OVER' : '★ YOU WIN! +25 COINS ★'}</p>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                {won && !over && (
                  <button type="button" className="w98-btn-ok" onClick={() => setKeepGoing(true)}>KEEP GOING</button>
                )}
                <button type="button" className="w98-btn-ok" onClick={reset}>NEW GAME</button>
              </div>
            </div>
          )}
          <div ref={boardRef} className="game2048-grid">
            {grid.map((v, i) => {
              const style = TILE_STYLES[v] || { bg: '#1f2937', fg: '#ffffff' }
              return (
                <div
                  key={i}
                  className="game2048-cell"
                  style={{ background: style.bg, color: style.fg }}
                >
                  {v > 0 && <span>{v}</span>}
                </div>
              )
            })}
          </div>
          <p className="snake-hint">ARROW KEYS / SWIPE · MERGE TILES · GET 2048</p>
        </div>
      </div>
    </div>
  )
}
