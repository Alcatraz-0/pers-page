import { useEffect, useRef, useState } from 'react'
import { useCanvasTheme } from '../theme/ThemeContext'
import { CONTACT_ITEMS } from '../data/index'
import PixelSprite from './PixelSprite'
import { addCoins } from '../utils/coins'
import { storageGetNumber, storageSet } from '../utils/storage'
import { playSuccess } from '../utils/sound'
import { createRainDrops, drawRainDrops } from '../utils/canvasRain'

const FPS = 24
const FRAME_MS = 1000 / FPS
const S = '/sprites/'
const T = '/tiles/'

function rand(min, max) { return min + Math.random() * (max - min) }
function randInt(min, max) { return Math.floor(rand(min, max + 1)) }

// ── 7-Sky Footer Weather Canvas (zero per-frame DOM reads; halts under reduced motion) ──
function useFooterWeatherCanvas(skyWeather, colorsRef, reducedMotion) {
  const ref = useRef(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d')
    let W = canvas.offsetWidth, H = canvas.offsetHeight
    canvas.width = W; canvas.height = H

    let raf = null, lastFrame = 0, time = 0, visible = true
    let particles = [], drops = [], bolt = null, nextBolt = 0

    function init() {
      bolt = null
      if (skyWeather === 'storm-rain') {
        drops = createRainDrops(140, W, H, { minSpeed: 10, maxSpeed: 18, minLen: 5, maxLen: 12, minAlpha: 0.18, maxAlpha: 0.45 })
        particles = []
        nextBolt = time + randInt(90, 220)
      } else if (skyWeather === 'snow') {
        drops = []
        particles = Array.from({ length: 65 }, () => ({
          x: rand(0, W), y: rand(0, H),
          vx: rand(-0.35, 0.35), vy: rand(0.55, 1.45),
          phase: rand(0, Math.PI * 2), r: rand(1.4, 3.0),
        }))
      } else if (skyWeather === 'petals') {
        drops = []
        particles = Array.from({ length: 34 }, () => ({
          x: rand(0, W), y: rand(0, H * 0.8),
          vx: rand(0.35, 0.95), vy: rand(0.4, 1.05),
          phase: rand(0, Math.PI * 2), r: rand(2.2, 4.0),
        }))
      } else if (skyWeather === 'fireflies' || skyWeather === 'dawn-mist' || skyWeather === 'sunset-glow') {
        drops = []
        const count = skyWeather === 'fireflies' ? 24 : 14
        particles = Array.from({ length: count }, () => ({
          x: rand(W * 0.08, W * 0.92),
          y: rand(H * 0.08, H * 0.65),
          vx: rand(-0.14, 0.14),
          vy: rand(-0.08, -0.01),
          phase: rand(0, Math.PI * 2),
          speed: rand(0.03, 0.07),
          r: skyWeather === 'sunset-glow' ? rand(1.4, 2.4) : rand(1.5, 2.8),
        }))
      } else {
        drops = []
        particles = []
      }
    }

    init()

    if (reducedMotion || skyWeather === 'butterflies' || skyWeather === 'golden' || skyWeather === 'clear') {
      ctx.clearRect(0, 0, W, H)
      return undefined
    }

    function drawBolt() {
      if (!bolt) return
      bolt.life++
      const alpha = bolt.life < 3 ? bolt.life / 3 : Math.max(0, 1 - (bolt.life - 3) / 10)
      if (alpha <= 0) { bolt = null; return }
      ctx.fillStyle = colorsRef.current.lightningFlash
      ctx.fillRect(0, 0, W, H)
      ctx.beginPath()
      let cx = bolt.x, cy = 0
      ctx.moveTo(cx, cy)
      for (let i = 0; i < 8; i++) {
        cx += rand(-20, 20)
        cy += (H * 0.55) / 8
        ctx.lineTo(cx, cy)
      }
      ctx.strokeStyle = colorsRef.current.lightning
      ctx.globalAlpha = alpha * 0.65
      ctx.lineWidth = 1.5
      ctx.stroke()
      ctx.globalAlpha = 1
    }

    function draw(ts) {
      if (!visible || document.hidden) { raf = null; return }
      if (ts - lastFrame < FRAME_MS) { raf = requestAnimationFrame(draw); return }
      lastFrame = ts
      ctx.clearRect(0, 0, W, H)
      const c = colorsRef.current

      if (skyWeather === 'storm-rain') {
        drawRainDrops(ctx, drops, W, H, 0.16, c.rain)
        if (time >= nextBolt) {
          bolt = { x: rand(W * 0.15, W * 0.85), life: 0 }
          nextBolt = time + randInt(120, 260)
        }
        drawBolt()
      } else if (skyWeather === 'snow') {
        ctx.fillStyle = c.ink
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i]
          p.x += p.vx + Math.sin(time * 0.025 + p.phase) * 0.45
          p.y += p.vy
          if (p.y > H) { p.y = -4; p.x = rand(0, W) }
          if (p.x < 0) p.x = W
          if (p.x > W) p.x = 0
          ctx.globalAlpha = 0.65
          ctx.fillRect(Math.round(p.x), Math.round(p.y), Math.ceil(p.r), Math.ceil(p.r))
        }
        ctx.globalAlpha = 1
      } else if (skyWeather === 'petals') {
        ctx.fillStyle = c.c2
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i]
          p.x += p.vx + Math.sin(time * 0.04 + p.phase) * 0.65
          p.y += p.vy
          if (p.y > H * 0.85) { p.y = -6; p.x = rand(-20, W * 0.9) }
          if (p.x > W + 8) p.x = -6
          ctx.globalAlpha = 0.72
          ctx.fillRect(Math.round(p.x), Math.round(p.y), Math.ceil(p.r * 1.4), Math.ceil(p.r * 0.8))
        }
        ctx.globalAlpha = 1
      } else if (skyWeather === 'aurora') {
        // Subtle undulating upper-sky aurora ribbons (alpha <= 0.16 to protect foreground readability)
        for (let band = 0; band < 3; band++) {
          ctx.beginPath()
          const baseY = H * (0.14 + band * 0.09)
          ctx.moveTo(0, baseY)
          for (let x = 0; x <= W; x += 28) {
            const wave = Math.sin(x * 0.008 + time * 0.025 + band * 1.4) * 22
            ctx.lineTo(x, baseY + wave)
          }
          ctx.lineTo(W, baseY + 56)
          ctx.lineTo(0, baseY + 56)
          ctx.closePath()
          ctx.fillStyle = band % 2 === 0 ? c.c1 : c.c2
          ctx.globalAlpha = 0.13 - band * 0.02
          ctx.fill()
        }
        ctx.globalAlpha = 1
      } else {
        const glowColor = skyWeather === 'sunset-glow' ? '#fbbf24' : (skyWeather === 'dawn-mist' ? '#fbcfe8' : c.firefly)
        const baseAlpha = skyWeather === 'dawn-mist' ? 0.35 : 0.72
        for (let i = 0; i < particles.length; i++) {
          const f = particles[i]
          f.x += f.vx + 0.2 * Math.sin(time * 0.018 + f.phase)
          f.y += f.vy + 0.1 * Math.cos(time * 0.014 + f.phase)
          if (f.x < W * 0.05) f.x = W * 0.88
          if (f.x > W * 0.95) f.x = W * 0.12
          if (f.y < H * 0.04) f.y = H * 0.6
          if (f.y > H * 0.7) f.y = H * 0.2
          const g = 0.45 + 0.55 * Math.sin(time * f.speed + f.phase)
          ctx.save()
          ctx.globalAlpha = baseAlpha * (0.4 + 0.6 * g)
          ctx.shadowBlur = 9 + g * 10
          ctx.shadowColor = glowColor
          ctx.beginPath()
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
          ctx.fillStyle = glowColor
          ctx.fill()
          ctx.restore()
        }
      }
      time++
      raf = requestAnimationFrame(draw)
    }

    function resize() {
      W = canvas.offsetWidth; H = canvas.offsetHeight
      canvas.width = W; canvas.height = H
      init()
    }
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      if (visible && !document.hidden && !raf) raf = requestAnimationFrame(draw)
    }, { threshold: 0 })
    io.observe(canvas)

    const onVisibility = () => {
      if (document.hidden) {
        if (raf) { cancelAnimationFrame(raf); raf = null }
      } else if (visible && !raf) {
        raf = requestAnimationFrame(draw)
      }
    }
    document.addEventListener('visibilitychange', onVisibility)

    raf = requestAnimationFrame(draw)
    return () => {
      if (raf) cancelAnimationFrame(raf)
      document.removeEventListener('visibilitychange', onVisibility)
      io.disconnect()
      ro.disconnect()
    }
  }, [skyWeather, colorsRef, reducedMotion])
  return ref
}

// ── Contact island (kept outside .fl-scene-layers so text stays sharp/unfiltered) ──
function ContactIsland() {
  return (
    <div className="contact-island">
      <div className="island-frame">
        <img src={`${T}grass_platform_top_left_corner.png`}  alt="" className="island-corner" loading="lazy" decoding="async" />
        <div className="island-edge island-edge-top" />
        <img src={`${T}grass_platform_top_right_corner.png`} alt="" className="island-corner" loading="lazy" decoding="async" />
        <div className="island-edge island-edge-left" />
        <div className="island-interior">
          {CONTACT_ITEMS.map(item => {
            const inner = (
              <><span className="card-icon">{item.icon}</span>
                <span className="card-label">{item.label}</span>
                <span className="card-value">{item.value}</span></>
            )
            if (item.href) {
              const isExternal = !item.href.startsWith('mailto:')
              return (
                <a
                  key={item.label}
                  href={item.href}
                  className="island-card"
                  target={isExternal ? '_blank' : undefined}
                  rel={isExternal ? 'noopener noreferrer' : undefined}
                >
                  {inner}
                </a>
              )
            }
            return (
              <div key={item.label} className="island-card">{inner}</div>
            )
          })}
        </div>
        <div className="island-edge island-edge-right" />
        <img src={`${T}grass_platform_bottom_left_corner.png`}  alt="" className="island-corner" loading="lazy" decoding="async" />
        <div className="island-edge island-edge-bottom" />
        <img src={`${T}grass_platform_bottom_right_corner.png`} alt="" className="island-corner" loading="lazy" decoding="async" />
      </div>
    </div>
  )
}

// ── Main ──────────────────────────────────────────────────────────────────────
export default function FooterLandscape() {
  const { colorsRef, skyId, skyWeather, reducedMotion } = useCanvasTheme()
  const weatherRef = useFooterWeatherCanvas(skyWeather, colorsRef, reducedMotion)
  const [catBubble, setCatBubble] = useState('')
  const catTimerRef = useRef(null)

  useEffect(() => () => clearTimeout(catTimerRef.current), [])

  const handleCatClick = () => {
    if (catBubble) return
    const dayKey = `cat-pets-${new Date().toISOString().slice(0, 10)}`
    const count = storageGetNumber(dayKey, 0, { min: 0 })
    playSuccess()
    if (count < 3) {
      addCoins(5)
      storageSet(dayKey, count + 1)
      setCatBubble('MEOW! +5 🪙')
    } else {
      setCatBubble('PURR... ♥')
    }
    clearTimeout(catTimerRef.current)
    catTimerRef.current = setTimeout(() => setCatBubble(''), 1800)
  }

  const handleCatKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      handleCatClick()
    }
  }

  const isDayFlora = skyWeather === 'butterflies' || skyWeather === 'golden'
  const showCandles = skyWeather === 'fireflies' || skyWeather === 'sunset-glow' || skyWeather === 'dawn-mist'
  const showButterflies = isDayFlora && !reducedMotion

  // Tree selection adapts to daylight vs twilight/storm skies
  const treeL = !isDayFlora ? `${T}Dragonwood Tree stage 5.png`    : `${T}Cherry Blossom Tree stage 6.png`
  const treeR = !isDayFlora ? `${T}Crystal Birch Tree stage 5.png` : `${T}Cedar Tree stage 6.png`
  const treeBgA = !isDayFlora ? `${T}Fir Tree stage 5.png`         : `${T}Birch Tree 1 stage 5.png`
  const treeBgB = !isDayFlora ? `${T}Birch Tree 1 stage 5.png`     : `${T}Hazel Tree stage 5.png`
  const treeBgC = !isDayFlora ? `${T}Cedar Tree stage 5.png`       : `${T}Fir Tree stage 5.png`

  const treeMidA = !isDayFlora ? `${T}Oak Tree stage 4.png`        : `${T}Apple Tree stage 4.png`
  const treeMidB = !isDayFlora ? `${T}Willow Tree stage 4.png`     : `${T}Oak Tree stage 4.png`
  const treeMidC = !isDayFlora ? `${T}Apple Tree stage 4.png`      : `${T}Willow Tree stage 4.png`

  return (
    <div className="footer-landscape" data-sky={skyId}>
      <canvas ref={weatherRef} className="landscape-canvas" aria-hidden="true" />
      {skyId === 'dawn' && <div className="dawn-fog" aria-hidden="true" />}

      {/* Atmospheric scene wrapper receives --scene-filter without blurring ContactIsland */}
      <div className="fl-scene-layers" aria-hidden="true">
        <div className="fl-bg-trees">
          <img src={treeBgA} alt="" className="fl-bg-tree" style={{ left: '10%' }} loading="lazy" decoding="async" />
          <img src={treeBgC} alt="" className="fl-bg-tree" style={{ left: '28%' }} loading="lazy" decoding="async" />
          <img src={treeBgB} alt="" className="fl-bg-tree" style={{ right: '26%' }} loading="lazy" decoding="async" />
          <img src={treeBgA} alt="" className="fl-bg-tree" style={{ right: '8%', transform: 'scaleX(-1) translateX(0)' }} loading="lazy" decoding="async" />
          <img src={`${S}animated_japanese_shrine_48x48.gif`} alt="" className="fl-shrine" />
          {showCandles && <>
            <img src={`${S}animated_candle_48x48.gif`}      alt="" className="fl-candle fl-candle-l" />
            <img src={`${S}animated_wall_candle_48x48.gif`} alt="" className="fl-candle fl-candle-r" />
          </>}
        </div>

        <div className="fl-midground">
          <img src={treeMidA} className="fl-sprite fl-tree-mid" alt="" style={{ left: '18%' }} />
          <img src={treeMidB} className="fl-sprite fl-tree-mid" alt="" style={{ left: '50%', transform: 'translateX(-50%)' }} />
          <img src={treeMidC} className="fl-sprite fl-tree-mid" alt="" style={{ right: '16%' }} />
        </div>

        <img src={treeL} alt="" className="fl-tree-fore fl-tree-fore-l" />
        <img src={treeR} alt="" className="fl-tree-fore fl-tree-fore-r" />

        <div className="fl-ground">
          <div className="fl-grass-edge" />
          <div className="fl-dirt" />
        </div>
      </div>

      <ContactIsland />

      <div className="fl-ground-sprites">
        <img src={`${S}animated_frog_2_idle_48x48.gif`} alt="" className="fl-sprite fl-frog fl-frog-sm" />
        <img src={`${S}animated_frog_idle_48x48.gif`}   alt="" className="fl-sprite fl-frog fl-frog-md" />
        <div
          className="fl-cat-wrap"
          role="button"
          tabIndex={0}
          aria-label="Pet the cat for 5 coins"
          onClick={handleCatClick}
          onKeyDown={handleCatKeyDown}
        >
          <img src={`${S}animated_cat_48x48.gif`} alt="" className="fl-sprite fl-cat" />
          {catBubble && <span className="cat-bubble">{catBubble}</span>}
        </div>
        <img src={`${S}animated_frog_3_idle_48x48.gif`} alt="" className="fl-sprite fl-frog fl-frog-md" />
        <img src={`${S}animated_frog_4_idle_48x48.gif`} alt="" className="fl-sprite fl-frog fl-frog-sm" />
        {isDayFlora ? <>
          <img src={`${S}animated_sprout_48x48.gif`}      alt="" className="fl-sprite fl-frog-sm" style={{ opacity: 0.85 }} />
          <img src={`${S}animated_butterfly_48x48.gif`}   alt="" className="fl-sprite fl-frog-sm" title="Butterfly" />
          <img src={`${S}animated_butterfly_4_48x48.gif`} alt="" className="fl-sprite fl-frog-sm" title="Butterfly" />
        </> : showCandles ? <>
          <img src={`${S}animated_candle_48x48.gif`}      alt="" className="fl-sprite fl-frog-sm" title="Candle"      style={{ opacity: 0.9 }} />
          <img src={`${S}animated_wall_candle_48x48.gif`} alt="" className="fl-sprite fl-frog-sm" title="Wall candle" style={{ opacity: 0.9 }} />
        </> : null}
        <img src={`${S}animated_coffee_48x48.gif`} alt="" className="fl-sprite fl-coffee" title="☕ Coffee break" />
      </div>

      {showButterflies && (
        <div className="fl-butterflies" aria-hidden="true">
          <img src={`${S}animated_butterfly_3_48x48.gif`} alt="" className="fl-butterfly" style={{ left: '24%',  animationDuration: '14s' }} />
          <img src={`${S}animated_butterfly_5_48x48.gif`} alt="" className="fl-butterfly" style={{ left: '50%',  animationDuration: '18s', animationDelay: '-5s'  }} />
          <img src={`${S}animated_butterfly_2_48x48.gif`} alt="" className="fl-butterfly" style={{ right: '22%', animationDuration: '16s', animationDelay: '-9s'  }} />
        </div>
      )}

      <div className="footer-sprite">
        <div className="sprite-walker"><PixelSprite /></div>
      </div>
    </div>
  )
}
