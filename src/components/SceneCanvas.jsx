import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react'
import { useCanvasTheme } from '../theme/ThemeContext'
import { createRainDrops, drawRainDrops } from '../utils/canvasRain'

// 20fps is plenty for ambient stars / rain — saves ~33% canvas draw cost vs 30.
const FPS = 20
const FRAME_MS = 1000 / FPS

function rand(min, max) { return min + Math.random() * (max - min) }
function randInt(min, max) { return Math.floor(rand(min, max + 1)) }

// Pixel-art star + shooting-star overlay for night skies
// Storm mode: rain + lightning (suppressed cleanly under prefers-reduced-motion)
// Day mode draws nothing — the PNG handles it
const SceneCanvas = forwardRef(function SceneCanvas({ mode = 'night' }, ref) {
  const { colorsRef, reducedMotion } = useCanvasTheme()
  const canvasRef       = useRef(null)
  const modeRef         = useRef(mode)
  const reinitRef       = useRef(false)
  const meteorShowerRef = useRef(false)
  const restartDrawRef  = useRef(null)

  useEffect(() => {
    if (modeRef.current !== mode) {
      const wasIdle = modeRef.current === 'none'
      modeRef.current = mode
      reinitRef.current = true
      if (wasIdle && mode !== 'none') restartDrawRef.current?.()
    }
  }, [mode])

  useImperativeHandle(ref, () => ({
    triggerMeteorShower() {
      if (!reducedMotion) meteorShowerRef.current = true
    },
  }), [reducedMotion])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d')

    let W = 0, H = 0, time = 0
    let raf = null, lastFrame = 0, visible = true
    let stars = [], shooters = [], nextShoot = 0, nightDrops = []
    let drops = [], lightning = null, nextLightning = 0
    let flies = [], softDrops = []

    function initStars() {
      stars = []
      for (let i = 0; i < 55; i++) stars.push({
        x: Math.floor(rand(0, W)), y: Math.floor(rand(0, H * 0.82)),
        size: 2, alpha: rand(0.7, 1), twinkle: rand(0.03, 0.06), phase: rand(0, Math.PI * 2),
      })
      for (let i = 0; i < 90; i++) stars.push({
        x: Math.floor(rand(0, W)), y: Math.floor(rand(0, H * 0.82)),
        size: 1, alpha: rand(0.4, 0.75), twinkle: rand(0.02, 0.05), phase: rand(0, Math.PI * 2),
      })
      for (let i = 0; i < 120; i++) stars.push({
        x: Math.floor(rand(0, W)), y: Math.floor(rand(0, H * 0.82)),
        size: 1, alpha: rand(0.15, 0.4), twinkle: rand(0.01, 0.03), phase: rand(0, Math.PI * 2),
      })
      shooters = []
      nextShoot = time + randInt(80, 200)
      nightDrops = createRainDrops(45, W, H, { minSpeed: 3, maxSpeed: 7, minLen: 2, maxLen: 5, minAlpha: 0.04, maxAlpha: 0.13 })
    }

    function drawStars(staticFrame = false) {
      const base = colorsRef.current.stars
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i]
        ctx.globalAlpha = staticFrame ? s.alpha * 0.75 : s.alpha * (0.5 + 0.5 * Math.sin(time * s.twinkle + s.phase))
        ctx.fillStyle = base
        ctx.fillRect(s.x, s.y, s.size, s.size)
      }
      ctx.globalAlpha = 1
    }

    function spawnShooter() {
      const angle = rand(Math.PI / 10, Math.PI / 3.5)
      const spd = rand(8, 16)
      shooters.push({
        x: rand(W * 0.05, W * 0.8),
        y: rand(H * 0.02, H * 0.28),
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: 0, maxLife: randInt(20, 38),
        trail: [],
      })
      nextShoot = time + randInt(150, 400)
    }

    function drawShooters() {
      const color = colorsRef.current.shooter
      shooters = shooters.filter(s => s.life < s.maxLife)
      shooters.forEach(s => {
        s.trail.push({ x: Math.floor(s.x), y: Math.floor(s.y) })
        if (s.trail.length > 18) s.trail.shift()
        s.x += s.vx; s.y += s.vy; s.life++

        const prog = 1 - s.life / s.maxLife
        ctx.fillStyle = color
        s.trail.forEach((p, i) => {
          const t = (i + 1) / s.trail.length
          ctx.globalAlpha = t * prog * 0.85
          const sz = t > 0.7 ? 2 : 1
          ctx.fillRect(p.x, p.y, sz, sz)
        })
        ctx.globalAlpha = prog
        ctx.fillRect(Math.floor(s.x), Math.floor(s.y), 2, 2)
      })
      ctx.globalAlpha = 1
    }

    function initRain() {
      drops = createRainDrops(220, W, H, { minSpeed: 14, maxSpeed: 26, minLen: 6, maxLen: 14, minAlpha: 0.25, maxAlpha: 0.55 })
      lightning = null
      nextLightning = time + randInt(60, 180)
    }

    function drawLightningBolt(sx, sy, targetY, alpha) {
      const segments = 12
      const segH = (targetY - sy) / segments
      let cx = sx, cy = sy
      ctx.beginPath()
      ctx.moveTo(cx, cy)
      for (let i = 0; i < segments; i++) {
        cx += rand(-30, 30)
        cy += segH
        ctx.lineTo(cx, cy)
      }
      ctx.strokeStyle = colorsRef.current.lightning
      ctx.globalAlpha = alpha
      ctx.lineWidth = alpha > 0.7 ? 2 : 1
      ctx.shadowBlur = 12 * alpha
      ctx.shadowColor = colorsRef.current.lightning
      ctx.stroke()
      ctx.shadowBlur = 0
      ctx.globalAlpha = 1
    }

    function spawnLightning() {
      lightning = {
        x: rand(W * 0.1, W * 0.9),
        y: rand(0, H * 0.15),
        targetY: H * rand(0.5, 0.85),
        life: 0,
        maxLife: 18,
      }
      nextLightning = time + randInt(90, 280)
    }

    function drawLightning() {
      if (!lightning) return
      const { life, maxLife, x, y, targetY } = lightning
      lightning.life++
      const alpha = life < 3 ? life / 3 : (life < 8 ? 1 : 1 - (life - 8) / (maxLife - 8))
      if (alpha <= 0) { lightning = null; return }

      ctx.fillStyle = colorsRef.current.lightningFlash
      ctx.globalAlpha = alpha
      ctx.fillRect(0, 0, W, H)
      ctx.globalAlpha = 1

      drawLightningBolt(x, y, targetY, alpha)
      if (alpha > 0.4) {
        const branchX = x + rand(-60, 60)
        const branchY = y + (targetY - y) * rand(0.3, 0.6)
        drawLightningBolt(branchX, branchY, branchY + (targetY - branchY) * 0.6, alpha * 0.6)
      }
    }

    function initEvening() {
      flies = Array.from({ length: 28 }, () => ({
        x: rand(W * 0.05, W * 0.95),
        y: rand(H * 0.3, H * 0.92),
        vx: rand(-0.4, 0.4),
        vy: rand(-0.25, 0.25),
        phase: rand(0, Math.PI * 2),
        speed: rand(0.04, 0.09),
        size: randInt(2, 3),
      }))
      softDrops = createRainDrops(60, W, H, { minSpeed: 4, maxSpeed: 9, minLen: 3, maxLen: 7, minAlpha: 0.08, maxAlpha: 0.22 })
    }

    function drawEvening() {
      drawRainDrops(ctx, softDrops, W, H, 0.12, colorsRef.current.rain)
      const firefly = colorsRef.current.firefly
      for (let i = 0; i < flies.length; i++) {
        const f = flies[i]
        f.x += f.vx; f.y += f.vy
        f.phase += f.speed
        if (f.x < 0) f.x = W; if (f.x > W) f.x = 0
        if (f.y < H * 0.25) f.vy += 0.02
        if (f.y > H * 0.95) f.vy -= 0.02

        const alpha = (0.4 + 0.6 * Math.abs(Math.sin(f.phase))) * 0.9
        ctx.fillStyle = firefly
        ctx.globalAlpha = alpha * 0.18
        ctx.fillRect(Math.floor(f.x) - 2, Math.floor(f.y) - 2, f.size + 4, f.size + 4)
        ctx.globalAlpha = alpha
        ctx.fillRect(Math.floor(f.x), Math.floor(f.y), f.size, f.size)
      }
      ctx.globalAlpha = 1
    }

    function init() {
      if (modeRef.current === 'night') initStars()
      else if (modeRef.current === 'storm') initRain()
      else if (modeRef.current === 'evening') initEvening()
    }

    function drawStatic() {
      ctx.clearRect(0, 0, W, H)
      if (modeRef.current === 'night') {
        initStars()
        drawStars(true)
      }
      // Under reduced motion, storm draws zero lightning/rain flashes and evening stays calm
    }

    function draw(ts) {
      if (reducedMotion || !visible || modeRef.current === 'none') { raf = null; return }
      if (ts - lastFrame < FRAME_MS) { raf = requestAnimationFrame(draw); return }
      lastFrame = ts

      if (reinitRef.current) { reinitRef.current = false; init() }

      if (meteorShowerRef.current) {
        meteorShowerRef.current = false
        if (modeRef.current === 'night' || modeRef.current === 'evening') {
          for (let i = 0; i < 10; i++) {
            const angle = rand(Math.PI / 10, Math.PI / 3.5)
            const spd = rand(10, 20)
            shooters.push({
              x: rand(W * 0.02, W * 0.75),
              y: rand(H * 0.01, H * 0.22),
              vx: Math.cos(angle) * spd,
              vy: Math.sin(angle) * spd,
              life: 0, maxLife: randInt(22, 42),
              trail: [],
            })
          }
          nextShoot = time + randInt(200, 400)
        }
      }

      ctx.clearRect(0, 0, W, H)

      if (modeRef.current === 'night') {
        drawStars()
        drawRainDrops(ctx, nightDrops, W, H, 0.15, colorsRef.current.rain)
        if (time >= nextShoot) spawnShooter()
        drawShooters()
      } else if (modeRef.current === 'storm') {
        drawRainDrops(ctx, drops, W, H, 0.18, colorsRef.current.rain)
        if (time >= nextLightning) spawnLightning()
        drawLightning()
      } else if (modeRef.current === 'evening') {
        drawEvening()
        if (shooters.length > 0) drawShooters()
      }

      time++
      raf = requestAnimationFrame(draw)
    }

    function resize() {
      W = canvas.offsetWidth; H = canvas.offsetHeight
      canvas.width = W; canvas.height = H
      if (reducedMotion) drawStatic()
      else init()
    }

    restartDrawRef.current = () => {
      if (reducedMotion) { drawStatic(); return }
      if (visible && !document.hidden && !raf) raf = requestAnimationFrame(draw)
    }

    const resizeObs = new ResizeObserver(resize)
    resizeObs.observe(canvas)
    resize()

    if (reducedMotion) {
      return () => {
        restartDrawRef.current = null
        resizeObs.disconnect()
      }
    }

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      if (visible && !document.hidden && !raf && modeRef.current !== 'none') raf = requestAnimationFrame(draw)
    }, { threshold: 0 })
    io.observe(canvas)
    if (modeRef.current !== 'none') raf = requestAnimationFrame(draw)

    const onVisibility = () => {
      if (document.hidden) {
        if (raf) { cancelAnimationFrame(raf); raf = null }
      } else if (!raf && visible && modeRef.current !== 'none') {
        raf = requestAnimationFrame(draw)
      }
    }
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      if (raf) cancelAnimationFrame(raf)
      raf = null; restartDrawRef.current = null
      document.removeEventListener('visibilitychange', onVisibility)
      io.disconnect(); resizeObs.disconnect()
    }
  }, [colorsRef, reducedMotion, mode])

  return (
    <canvas
      ref={canvasRef}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 2 }}
    />
  )
})

export default SceneCanvas
