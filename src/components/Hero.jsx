import { useState, useEffect, useRef, useCallback } from 'react'
import { useTypewriter } from '../hooks/useTypewriter'
import { STATS } from '../data/index'
import SceneCanvas from './SceneCanvas'

const ROLES = [
  'SOFTWARE ENGINEER · ML & CLOUD INFRA',
  'FOUNDING ENGINEER @ OPLEXA · EX-SAMPL LAB',
  'MS COMPUTER SCIENCE @ UIC · GPA 4.0 / 4.0',
]

const HERO_TAGS = ['PYTHON', 'PYTORCH', 'AWS', 'KUBERNETES', 'DOCKER', 'RAG / LLM', 'FPGA / HLS4ML', 'REACT / THREE.JS']

export const SKY_STATES = [
  { id: 'night',     label: 'NIGHT',     icon: '◐', dark: true,  canvas: 'night',
    variants: ['/sky/night.png', '/sky/night_2.png', '/sky/night_3.png'] },
  { id: 'dawn',      label: 'DAWN',      icon: '◑', dark: true,  canvas: 'none',
    variants: ['/sky/dawn.png', '/sky/dawn_2.png', '/sky/dawn_3.png', '/sky/dawn_4.png'] },
  { id: 'day',       label: 'DAY',       icon: '○', dark: false, canvas: 'none',
    variants: ['/sky/day.png', '/sky/day_2.png', '/sky/day_3.png', '/sky/day_4.png'] },
  { id: 'afternoon', label: 'AFTERNOON', icon: '◔', dark: false, canvas: 'none',
    variants: ['/sky/afternoon.png', '/sky/afternoon_2.png', '/sky/afternoon_3.png', '/sky/afternoon_4.png'] },
  { id: 'sunset',    label: 'SUNSET',    icon: '◕', dark: true,  canvas: 'none',
    variants: ['/sky/sunset.png', '/sky/sunset_2.png', '/sky/sunset_3.png', '/sky/sunset_4.png'] },
  { id: 'evening',   label: 'EVENING',   icon: '●', dark: true,  canvas: 'evening',
    variants: ['/sky/evening.png', '/sky/evening_2.png', '/sky/evening_3.png', '/sky/evening_4.png'] },
  { id: 'storm',     label: 'STORM',     icon: '⚡', dark: true,  canvas: 'storm',
    variants: ['/sky/storm.png', '/sky/storm_2.png'] },
]

const N = SKY_STATES.length
const SCROLL_ROOM_VH = 0.5  // extra scroll room as fraction of hero height

export function skyIdxFromTime() {
  const h = new Date().getHours()
  if (h < 5)  return 0
  if (h < 7)  return 1
  if (h < 16) return 2
  if (h < 18) return 3
  if (h < 20) return 4
  if (h < 22) return 5
  return 0
}

function initialSkyIdx(dark) {
  const timed = skyIdxFromTime()
  if (SKY_STATES[timed].dark === dark) return timed
  return dark ? 0 : 2
}

// 3 butterflies instead of 6 — each animated GIF burns CPU on decode.
const BUTTERFLIES = [
  { src: '/sprites/animated_butterfly_48x48.gif',   style: { top: '12%', left: '8%',  animationDelay: '0s',   animationDuration: '14s' } },
  { src: '/sprites/animated_butterfly_3_48x48.gif', style: { top: '18%', left: '55%', animationDelay: '-8s', animationDuration: '16s' } },
  { src: '/sprites/animated_butterfly_5_48x48.gif', style: { top: '34%', left: '78%', animationDelay: '-4s', animationDuration: '20s' } },
]

function randVariant(idx) {
  return Math.floor(Math.random() * SKY_STATES[idx].variants.length)
}
function nextVariant(idx, curV) {
  const len = SKY_STATES[idx].variants.length
  if (len <= 1) return 0
  let next
  do { next = Math.floor(Math.random() * len) } while (next === curV % len)
  return next
}

// Isolated child so typewriter updates do not re-render the full Hero tree
function HeroRole() {
  const role = useTypewriter(ROLES)
  return (
    <p className="hero-role">
      {role}
      <span className="tw-cursor" aria-hidden="true" />
    </p>
  )
}

export default function Hero({ dark, hasSavedTheme, onSkyThemeChange }) {
  const [skyIdx, setSkyIdx] = useState(() => initialSkyIdx(dark))
  const [variantIdx, setVariantIdx] = useState(() => randVariant(initialSkyIdx(dark)))
  const [variantFading, setVariantFading] = useState(false)

  const heroVisibleRef = useRef(true)
  const skyIdxRef      = useRef(skyIdx)
  const variantIdxRef  = useRef(variantIdx)
  const manualRef      = useRef(Boolean(hasSavedTheme))
  const fadeTimerRef   = useRef(null)
  const heroRef       = useRef(null)
  const skyStackRef   = useRef(null)
  const heroInnerRef  = useRef(null)
  const sliderRef     = useRef(null)
  const horizonRef    = useRef(null)
  const sceneRef      = useRef(null)
  const scrollYRef    = useRef(0)
  const mouseOffRef   = useRef({ x: 0, y: 0 })
  const cloudFarRef   = useRef(null)
  const cloudMidRef   = useRef(null)
  const cloudNearRef  = useRef(null)

  const sky = SKY_STATES[skyIdx]
  const currentBg = sky.variants[variantIdx % sky.variants.length]

  useEffect(() => { skyIdxRef.current = skyIdx }, [skyIdx])
  useEffect(() => { variantIdxRef.current = variantIdx }, [variantIdx])
  useEffect(() => { if (hasSavedTheme) manualRef.current = true }, [hasSavedTheme])
  useEffect(() => () => clearTimeout(fadeTimerRef.current), [])

  // Sync sky when App's dark theme changes externally (e.g. Nav theme button)
  useEffect(() => {
    setSkyIdx(prev => {
      if (SKY_STATES[prev].dark === dark) return prev
      manualRef.current = true
      const nextIdx = dark ? 0 : 2
      setVariantIdx(randVariant(nextIdx))
      return nextIdx
    })
  }, [dark])

  // Lazy-preload only the active sky state's next variant instead of all 25 PNGs on mount
  useEffect(() => {
    const nextIdx = (variantIdx + 1) % SKY_STATES[skyIdx].variants.length
    const img = new Image()
    img.src = SKY_STATES[skyIdx].variants[nextIdx]
  }, [skyIdx, variantIdx])

  // 60s tick — cycle variant; advance sky state by clock only when user has not chosen a theme
  useEffect(() => {
    const tick = () => {
      const target = manualRef.current ? skyIdxRef.current : skyIdxFromTime()
      setSkyIdx(target)
      setVariantIdx(nextVariant(target, variantIdxRef.current))
      if (!manualRef.current) {
        onSkyThemeChange?.(SKY_STATES[target].dark, false)
      }
    }
    const id = setInterval(tick, 60_000)
    return () => clearInterval(id)
  }, [onSkyThemeChange])

  // Parallax — event-driven (no continuous rAF). Sleeps completely when idle, off-screen, or tab hidden.
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) return

    const hero = heroRef.current
    const hasFinePointer = window.matchMedia('(pointer: fine)').matches

    let heroH = hero.offsetHeight
    let visible = true
    let raf = 0
    let pending = false

    function paint() {
      pending = false
      raf = 0
      if (!visible) return

      const sY = scrollYRef.current
      const { x, y } = mouseOffRef.current
      const scrollRoom = heroH * SCROLL_ROOM_VH
      const prog = Math.min(1, Math.max(0, sY / scrollRoom))

      const stack = skyStackRef.current
      if (stack) stack.style.transform =
        `translate3d(${-x * 0.003}px, ${-(sY * 0.06) - (y * 0.002)}px, 0)`

      if (cloudFarRef.current)  cloudFarRef.current.style.transform  = `translate3d(${-x * 0.008}px, ${-y * 0.004 + sY * 0.04}px, 0)`
      if (cloudMidRef.current)  cloudMidRef.current.style.transform  = `translate3d(${-x * 0.014}px, ${-y * 0.007 + sY * 0.08}px, 0)`
      if (cloudNearRef.current) cloudNearRef.current.style.transform = `translate3d(${x  * 0.006}px, ${y  * 0.003 + sY * 0.13}px, 0)`

      const inner = heroInnerRef.current
      if (inner) {
        const fadeProg = Math.max(0, (prog - 0.4) / 0.55)
        inner.style.opacity = String(Math.max(0, 1 - fadeProg))
        inner.style.transform = `translate3d(0, ${-prog * 50}px, 0)`
      }

      const slider = sliderRef.current
      if (slider) slider.style.opacity = String(Math.max(0, 1 - prog * 2.5))

      const horizon = horizonRef.current
      if (horizon) {
        horizon.style.opacity = String(Math.min(1, prog * 2.2))
        horizon.style.transform = `translate3d(0, ${(1 - prog) * 40}px, 0)`
      }
    }

    function schedule() {
      if (pending || document.hidden || !visible) return
      pending = true
      raf = requestAnimationFrame(paint)
    }

    const onScroll = () => { scrollYRef.current = window.scrollY; schedule() }
    const onMouse = (e) => {
      const r = hero.getBoundingClientRect()
      mouseOffRef.current = {
        x: e.clientX - r.left - r.width / 2,
        y: e.clientY - r.top  - r.height / 2,
      }
      schedule()
    }
    const onLeave = () => { mouseOffRef.current = { x: 0, y: 0 }; schedule() }
    const onResize = () => { heroH = hero.offsetHeight; schedule() }
    const onVisibility = () => { if (!document.hidden) schedule() }

    const heroObs = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      heroVisibleRef.current = visible
      if (visible) schedule()
    }, { rootMargin: '200px 0px -200px 0px' })
    heroObs.observe(hero)

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    document.addEventListener('visibilitychange', onVisibility)
    if (hasFinePointer) {
      hero.addEventListener('mousemove', onMouse)
      hero.addEventListener('mouseleave', onLeave)
    }
    paint()

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      document.removeEventListener('visibilitychange', onVisibility)
      if (hasFinePointer) {
        hero.removeEventListener('mousemove', onMouse)
        hero.removeEventListener('mouseleave', onLeave)
      }
      if (raf) cancelAnimationFrame(raf)
      heroObs.disconnect()
    }
  }, [])

  const handleManualSelect = (i) => {
    manualRef.current = true
    clearTimeout(fadeTimerRef.current)
    if (i === skyIdx) {
      setVariantFading(true)
      fadeTimerRef.current = setTimeout(() => {
        setVariantIdx(v => nextVariant(i, v))
        setVariantFading(false)
      }, 260)
    } else {
      setSkyIdx(i)
      setVariantIdx(randVariant(i))
      onSkyThemeChange?.(SKY_STATES[i].dark, true)
    }
  }

  const showButterflies = skyIdx === 2 || skyIdx === 3
  const showMoon = sky.id === 'night' || sky.id === 'evening'
  const cloudSet = sky.id

  const handleMoonClick = useCallback(() => {
    sceneRef.current?.triggerMeteorShower()
  }, [])

  return (
    <div className="hero-scroll-space">
      <section id="hero" data-sky={sky.id} ref={heroRef}>

        {/* Active sky PNG layer — loads only the active image instead of all 25 up front */}
        <div className="sky-bg-stack" ref={skyStackRef} aria-hidden="true">
          <div
            className="sky-bg-layer"
            style={{
              backgroundImage: `url('${currentBg}')`,
              opacity: variantFading ? 0 : 1,
              transition: variantFading ? 'opacity 0.26s ease' : 'opacity 0.8s ease-in-out',
            }}
          />
        </div>

        {/* Parallax cloud layers — 3 depths */}
        <div className="hero-parallax-clouds" aria-hidden="true">
          <div ref={cloudFarRef}  className="hpc-layer hpc-far"  style={{ backgroundImage: `url('/clouds/${cloudSet}_far.png')`  }} />
          <div ref={cloudMidRef}  className="hpc-layer hpc-mid"  style={{ backgroundImage: `url('/clouds/${cloudSet}_mid.png')`  }} />
          <div ref={cloudNearRef} className="hpc-layer hpc-near" style={{ backgroundImage: `url('/clouds/${cloudSet}_near.png')` }} />
        </div>

        {/* Dawn fog */}
        {sky.id === 'dawn' && <div className="dawn-fog" aria-hidden="true" />}

        {/* Horizon reveal — rises from bottom on scroll */}
        <div className="hero-horizon" ref={horizonRef} data-sky={sky.id} aria-hidden="true" />

        {/* Stars / fireflies / rain canvas */}
        <SceneCanvas ref={sceneRef} mode={sky.canvas} />

        {/* Clickable moon — night and evening only */}
        {showMoon && (
          <button
            type="button"
            className="hero-moon"
            onClick={handleMoonClick}
            title="Click for meteor shower"
            aria-label="Trigger meteor shower"
          />
        )}

        {showButterflies && BUTTERFLIES.map((b, i) => (
          <img key={i} src={b.src} alt="" loading="lazy" decoding="async" className="hero-butterfly-gif" style={b.style} />
        ))}

        <div className="hero-inner" ref={heroInnerRef}>
          <p className="hero-eyebrow">// PLAYER ONE — READY</p>

          <h1 className="hero-name">ANAND<br />MEENA</h1>

          <HeroRole />

          <p className="hero-bio">
            Software Engineer and MS CS graduate from the University of Illinois Chicago (GPA 4.0 / 4.0), based in San Francisco.
            I build at the intersection of machine learning, cloud infrastructure, and distributed systems —
            from multi-cloud GPU orchestration and Three.js digital twins at Oplexa to FPGA inference pipelines
            at UIC SAMPL Lab and multimodal RAG systems for SEC 10-K analysis.
          </p>

          <div className="hero-tags">
            {HERO_TAGS.map(t => <span key={t} className="tag">{t}</span>)}
          </div>

          <div className="hero-cta">
            <a href="#projects" className="btn btn-primary">VIEW PROJECTS</a>
            <a href="#contact" className="btn btn-outline">GET IN TOUCH</a>
            <a href="mailto:anand.01ntgy@gmail.com" className="btn btn-outline">EMAIL ME</a>
          </div>

          <div className="hero-stats">
            {STATS.map(s => (
              <div key={s.label} className="stat-card">
                <span className="stat-value">{s.value}</span>
                <span className="stat-label">{s.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Time-of-day slider */}
        <div className="sky-slider-wrap" ref={sliderRef}>
          <div className="sky-slider-track" role="group" aria-label="Time of day sky theme">
            {SKY_STATES.map((s, i) => (
              <button
                key={s.id}
                type="button"
                className={`sky-slider-stop${i === skyIdx ? ' active' : ''}`}
                onClick={() => handleManualSelect(i)}
                title={s.label}
                aria-label={`Set sky to ${s.label.toLowerCase()}`}
                aria-pressed={i === skyIdx}
              >
                <span className="sky-stop-icon" aria-hidden="true">{s.icon}</span>
                <span className="sky-stop-label">{s.label}</span>
                {i === skyIdx && s.variants.length > 1 && (
                  <span className="sky-variant-dots" aria-hidden="true">
                    {s.variants.map((_, vi) => (
                      <span key={vi} className={`sky-variant-dot${vi === variantIdx % s.variants.length ? ' on' : ''}`} />
                    ))}
                  </span>
                )}
              </button>
            ))}
            <div
              className="sky-slider-fill"
              aria-hidden="true"
              style={{ width: `calc(${(skyIdx / (N - 1)) * 100}% - 6px)` }}
            />
          </div>
        </div>

      </section>
    </div>
  )
}
