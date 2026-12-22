import { useEffect, useRef, useState } from 'react'
import { useModalA11y } from '../hooks/useModalA11y'
import { useCanvasTheme } from '../theme/ThemeContext'
import { addCoins } from '../utils/coins'
import { playEat, playSuccess, playGameOver, playBlip } from '../utils/sound'
import { storageGetNumber, storageSet } from '../utils/storage'

const W = 400, H = 300, PW = 28, INV_COLS = 8, INV_ROWS = 4
const SHIP_TOP = H - PW - 14   // 258
const SHIP_BOT = H - PW + 4    // 276

function drawBug(ctx, x, y, frame, bodyColor, eyeColor) {
  ctx.fillStyle = bodyColor
  ctx.fillRect(x + 2, y + 2, 10, 8)
  ctx.fillStyle = eyeColor
  ctx.fillRect(x + 3, y + 3, 2, 2); ctx.fillRect(x + 9, y + 3, 2, 2)
  ctx.fillStyle = bodyColor
  if (frame % 2 === 0) { ctx.fillRect(x + 1, y, 2, 3); ctx.fillRect(x + 11, y, 2, 3) }
  else { ctx.fillRect(x, y + 1, 3, 2); ctx.fillRect(x + 11, y + 1, 3, 2) }
  ctx.fillRect(x, y + 7, 3, 2); ctx.fillRect(x + 4, y + 9, 6, 2); ctx.fillRect(x + 11, y + 7, 3, 2)
}

function GameCanvas({ onClose, onOver }) {
  const { colorsRef } = useCanvasTheme()
  const canvasRef = useRef(null)
  const [ui, setUi] = useState({ lives: 3, score: 0 })

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return
    const ctx = canvas.getContext('2d')
    let raf = null, playerX = W / 2 - PW / 2, bullets = [], bombs = [], invFrame = 0, invTimer = 0
    let invDX = 1.2, lives = 3, score = 0, wave = 1, bombTimer = 0

    const makeInvaders = () => {
      const a = []
      for (let r = 0; r < INV_ROWS; r++)
        for (let c = 0; c < INV_COLS; c++)
          a.push({ x: 24 + c * 42, y: 30 + r * 32, alive: true })
      return a
    }
    let inv = makeInvaders()

    const fireBullet = () => {
      if (bullets.length < 3) {
        bullets.push({ x: playerX + PW / 2, y: SHIP_TOP - 6 })
        playBlip(880)
      }
    }

    const keys = {}
    const onKey = e => {
      if (e.key === ' ' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') e.preventDefault()
      keys[e.key] = e.type === 'keydown'
      if (e.key === ' ' && e.type === 'keydown') fireBullet()
    }
    const onBlur = () => { Object.keys(keys).forEach(k => { keys[k] = false }) }
    window.addEventListener('keydown', onKey)
    window.addEventListener('keyup', onKey)
    window.addEventListener('blur', onBlur)
    document.addEventListener('visibilitychange', onBlur)

    let touchStartX = 0, touchStartY = 0, touchMoved = false
    const onTouchStart = e => {
      e.preventDefault()
      if (!e.touches.length) return
      const t = e.touches[0]
      touchStartX = t.clientX; touchStartY = t.clientY; touchMoved = false
    }
    const onTouchMove = e => {
      e.preventDefault()
      if (!e.touches.length) return
      const t = e.touches[0]
      const r = canvas.getBoundingClientRect()
      const scale = W / r.width
      playerX = Math.min(W - PW, Math.max(0, (t.clientX - r.left) * scale - PW / 2))
      if (Math.abs(t.clientX - touchStartX) > 6 || Math.abs(t.clientY - touchStartY) > 6) {
        touchMoved = true
      }
    }
    const onTouchEnd = e => {
      e.preventDefault()
      if (!touchMoved) fireBullet()
    }
    canvas.addEventListener('touchstart', onTouchStart, { passive: false })
    canvas.addEventListener('touchmove',  onTouchMove,  { passive: false })
    canvas.addEventListener('touchend',   onTouchEnd,   { passive: false })

    let last = 0
    const die = () => {
      const prevBest = storageGetNumber('invaders-best', 0, { min: 0 })
      if (score > prevBest) storageSet('invaders-best', score)
      onOver(score)
      playGameOver()
    }

    const loop = ts => {
      const dt = last ? Math.min(32, Math.max(0, ts - last)) : 16.67
      last = ts
      const step = dt / 16.67

      const c = colorsRef.current
      ctx.fillStyle = c.bg; ctx.fillRect(0, 0, W, H)

      if (keys['ArrowLeft'])  playerX = Math.max(0, playerX - 3 * step)
      if (keys['ArrowRight']) playerX = Math.min(W - PW, playerX + 3 * step)

      invTimer += dt
      if (invTimer > 400) { invFrame++; invTimer = 0 }

      let alive = inv.filter(i => i.alive)

      if (!alive.length) {
        addCoins(15); playSuccess(); wave++
        inv = makeInvaders()
        bombs = []
        bullets = []
        bombTimer = 0
        invDX = 1.2 + (wave - 1) * 0.25
        alive = inv.filter(i => i.alive)
      }

      // Advance then clamp strictly within bounds on wall bounce so invaders never jitter-trap
      inv.forEach(i => { if (i.alive) i.x += invDX * step })
      const lm = Math.min(...alive.map(i => i.x))
      const rm = Math.max(...alive.map(i => i.x + 14))
      if (rm > W - 4 || lm < 4) {
        const shift = rm > W - 4 ? (W - 4) - rm : 4 - lm
        inv.forEach(i => {
          if (i.alive) { i.x += shift; i.y += 16 }
        })
        invDX *= -1
      }

      if (alive.some(i => i.y + 12 >= SHIP_TOP)) {
        lives--
        setUi(u => ({ ...u, lives }))
        if (lives <= 0) { die(); return }
        inv = makeInvaders()
        bombs = []
        bullets = []
      }

      bombTimer += dt
      if (bombTimer > 1200 / wave && alive.length) {
        bombTimer = 0
        const sh = alive[Math.floor(Math.random() * alive.length)]
        bombs.push({ x: sh.x + 7, y: sh.y + 14 })
      }
      bombs.forEach(b => { b.y += 2.5 * step })
      let playerHit = false
      bombs = bombs.filter(b => {
        // Accurate ship hitbox: y = SHIP_TOP (258) .. SHIP_BOT (276)
        if (b.y + 8 >= SHIP_TOP && b.y <= SHIP_BOT && b.x + 2 >= playerX && b.x - 1 <= playerX + PW) {
          lives--; setUi(u => ({ ...u, lives })); playBlip(200)
          if (lives <= 0) playerHit = true
          return false
        }
        return b.y < H
      })
      if (playerHit) { die(); return }

      bullets.forEach(b => { b.y -= 5 * step })
      bullets = bullets.filter(b => {
        if (b.y < 0) return false
        // Break after first invader hit so 1 bullet cannot multi-kill
        for (const i of inv) {
          if (!i.alive) continue
          if (b.x + 2 >= i.x && b.x - 1 <= i.x + 14 && b.y <= i.y + 14 && b.y + 8 >= i.y) {
            i.alive = false
            score += 20
            setUi(u => ({ ...u, score: u.score + 20 }))
            addCoins(2)
            playEat()
            return false
          }
        }
        return true
      })

      inv.forEach(i => { if (i.alive) drawBug(ctx, i.x, i.y, invFrame, c.invaderBug, c.invaderBug === c.ink ? c.bg : c.ink) })

      ctx.fillStyle = c.c1
      ctx.fillRect(playerX, H - PW - 8, PW, 12)
      ctx.fillRect(playerX + PW / 2 - 3, SHIP_TOP, 6, 6)

      ctx.fillStyle = c.gold
      bullets.forEach(b => ctx.fillRect(b.x - 1, b.y, 3, 8))

      ctx.fillStyle = c.err
      bombs.forEach(b => ctx.fillRect(b.x - 1, b.y, 3, 8))

      ctx.fillStyle = c.muted; ctx.font = '10px monospace'; ctx.textAlign = 'left'
      ctx.fillText(`♥${lives}  SCORE:${score}  WAVE:${wave}`, 6, 14)
      ctx.fillText('←→ / DRAG MOVE · SPACE / TAP SHOOT', 6, H - 4)

      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('keyup', onKey)
      window.removeEventListener('blur', onBlur)
      document.removeEventListener('visibilitychange', onBlur)
      canvas.removeEventListener('touchstart', onTouchStart)
      canvas.removeEventListener('touchmove',  onTouchMove)
      canvas.removeEventListener('touchend',   onTouchEnd)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <div className="snake-header">
        <span id="invaders-title" className="snake-title">👾 BUG BLASTER</span>
        <span className="snake-scores">♥{ui.lives} · {ui.score}pts</span>
        <button type="button" className="snake-close" onClick={onClose} aria-label="Close Bug Blaster">✕</button>
      </div>
      <canvas ref={canvasRef} width={W} height={H} />
    </>
  )
}

export default function SpaceInvaders({ onClose }) {
  const modalRef = useRef(null)
  useModalA11y(modalRef, onClose)

  const [gameKey, setGameKey] = useState(0)
  const [finalScore, setFinalScore] = useState(null)

  const handleRetry = () => { setFinalScore(null); setGameKey(k => k + 1) }

  return (
    <div className="snake-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div
        ref={modalRef}
        className="snake-modal invaders-modal arcade-surface"
        role="dialog"
        aria-modal="true"
        aria-labelledby="invaders-title"
        tabIndex={-1}
      >
        {finalScore === null
          ? <GameCanvas key={gameKey} onClose={onClose} onOver={setFinalScore} />
          : (
            <div style={{ textAlign: 'center', padding: '2rem' }}>
              <p id="invaders-title" className="snake-title">👾 BUG BLASTER</p>
              <p className="snake-hint" style={{ margin: '0.75rem 0', borderTop: 'none' }}>GAME OVER — {finalScore}pts</p>
              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                <button type="button" className="w98-btn-ok" onClick={handleRetry}>RETRY</button>
                <button type="button" className="w98-btn-ok" onClick={onClose}>CLOSE</button>
              </div>
            </div>
          )
        }
      </div>
    </div>
  )
}
