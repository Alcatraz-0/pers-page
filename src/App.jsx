import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import Nav from './components/Nav'
import Hero, { SKY_STATES, skyIdxFromTime } from './components/Hero'
import Projects from './components/Projects'
import Skills from './components/Skills'
import Contact from './components/Contact'
import Research from './components/Research'
import Timeline from './components/Timeline'
import Now from './components/Now'
import Footer from './components/Footer'
import BootSequence from './components/BootSequence'
import AchievementToast from './components/AchievementToast'
import Terminal from './components/Terminal'
import ScrollProgress from './components/ScrollProgress'
import Cursor from './components/Cursor'
import ScrollWalker from './components/ScrollWalker'
import PlayerStats from './components/PlayerStats'
import CoinDisplay from './components/CoinDisplay'
import HireMeXP from './components/HireMeXP'
import ErrorBoundary from './components/ErrorBoundary'
import { useKonami } from './hooks/useKonami'
import { addCoins } from './utils/coins'
import { storageGet, storageSet, sessionGet, sessionSet } from './utils/storage'

const WhackABug = lazy(() => import('./components/WhackABug'))
const SnakeGame = lazy(() => import('./components/SnakeGame'))
const Game2048 = lazy(() => import('./components/Game2048'))
const BreakoutGame = lazy(() => import('./components/BreakoutGame'))
const SpaceInvaders = lazy(() => import('./components/SpaceInvaders'))
const QuizGame = lazy(() => import('./components/QuizGame'))
const Guestbook = lazy(() => import('./components/Guestbook'))
const RpgGame = lazy(() => import('./components/RpgGame'))
const CodeTyper = lazy(() => import('./components/CodeTyper'))
const Leaderboard = lazy(() => import('./components/Leaderboard'))
const CoinShop    = lazy(() => import('./components/CoinShop'))

function getInitialTheme() {
  const saved = storageGet('theme')
  if (saved === 'dark') return { dark: true, saved: true }
  if (saved === 'light') return { dark: false, saved: true }
  return { dark: SKY_STATES[skyIdxFromTime()].dark, saved: false }
}

export default function App() {
  const initialTheme = useRef(null)
  if (initialTheme.current === null) initialTheme.current = getInitialTheme()

  const [dark, setDark] = useState(initialTheme.current.dark)
  const darkRef = useRef(dark)
  darkRef.current = dark
  const [hasSavedTheme, setHasSavedTheme] = useState(initialTheme.current.saved)
  const [lightPalette, setLightPalette] = useState(
    () => storageGet('palette-light', 'seafoam')
  )
  const [darkPalette, setDarkPalette] = useState(
    () => storageGet('palette-dark', 'ocean')
  )
  const [booted, setBooted]       = useState(() => sessionGet('booted') === 'true')
  const [termOpen, setTermOpen]   = useState(false)
  const [snakeOpen, setSnakeOpen] = useState(false)
  const [game2048Open, setGame2048Open]   = useState(false)
  const [breakoutOpen, setBreakoutOpen]   = useState(false)
  const [invadersOpen, setInvadersOpen]   = useState(false)
  const [typerOpen, setTyperOpen]         = useState(false)
  const [quizOpen, setQuizOpen]   = useState(false)
  const [rpgOpen, setRpgOpen]     = useState(false)
  const [wabActive, setWabActive] = useState(false)
  const [guestOpen, setGuestOpen] = useState(false)
  const [scoresOpen, setScoresOpen] = useState(false)
  const [shopOpen, setShopOpen]       = useState(false)
  const [launcherOpen, setLauncherOpen] = useState(false)
  const [konamiOn, setKonamiOn]   = useState(false)
  const [transitioning, setTransitioning] = useState(false)
  const darkTimerRef = useRef(null)

  const palette = dark ? darkPalette : lightPalette

  const setPalette = (id) => {
    if (dark) { setDarkPalette(id);  storageSet('palette-dark',  id) }
    else      { setLightPalette(id); storageSet('palette-light', id) }
  }

  const handleBootDone = useCallback(() => {
    sessionSet('booted', 'true')
    setBooted(true)
  }, [])

  const toggleDark = useCallback(() => {
    clearTimeout(darkTimerRef.current)
    setTransitioning(true)
    darkTimerRef.current = setTimeout(() => {
      const next = !darkRef.current
      darkRef.current = next
      setDark(next)
      storageSet('theme', next ? 'dark' : 'light')
      setHasSavedTheme(true)
      setTransitioning(false)
    }, 180)
  }, [])

  const handleSkyThemeChange = useCallback((nextDark, persist = true) => {
    clearTimeout(darkTimerRef.current)
    setTransitioning(false)
    darkRef.current = nextDark
    setDark(nextDark)
    if (persist) {
      setHasSavedTheme(true)
      storageSet('theme', nextDark ? 'dark' : 'light')
    }
  }, [])

  useEffect(() => () => clearTimeout(darkTimerRef.current), [])

  useEffect(() => {
    const next = dark ? 'dark' : 'light'
    if (document.documentElement.getAttribute('data-theme') !== next) {
      document.documentElement.setAttribute('data-theme', next)
    }
  }, [dark])

  useEffect(() => {
    document.documentElement.setAttribute('data-palette', palette)
  }, [palette])

  useEffect(() => {
    if (storageGet('first-visit-gift')) return
    const t = setTimeout(() => {
      if (storageGet('first-visit-gift')) return
      storageSet('first-visit-gift', 'true')
      addCoins(10)
    }, 2500)
    return () => clearTimeout(t)
  }, [])

  const activateKonami = useCallback(() => {
    addCoins(50)
    setKonamiOn(true)
    document.documentElement.classList.add('konami')
    setTimeout(() => {
      document.documentElement.classList.remove('konami')
      setKonamiOn(false)
    }, 6000)
  }, [])
  useKonami(activateKonami)

  // Unified Escape handler for non-modal overlays (modals handle Escape via useModalA11y)
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      const tag = e.target?.tagName
      const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable
      if (typing) return
      setTermOpen(false)
      setWabActive(false)
      setLauncherOpen(false)
      setSnakeOpen(false)
      setQuizOpen(false)
      setRpgOpen(false)
      setGuestOpen(false)
      setGame2048Open(false)
      setBreakoutOpen(false)
      setInvadersOpen(false)
      setTyperOpen(false)
      setScoresOpen(false)
      setShopOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const closeAllModals = useCallback(() => {
    setSnakeOpen(false)
    setQuizOpen(false)
    setRpgOpen(false)
    setGuestOpen(false)
    setGame2048Open(false)
    setBreakoutOpen(false)
    setInvadersOpen(false)
    setTyperOpen(false)
    setScoresOpen(false)
    setShopOpen(false)
    setWabActive(false)
  }, [])

  return (
    <>
      <a href="#main-content" className="skip-link">Skip to content</a>

      {!booted && <BootSequence onDone={handleBootDone} />}
      {transitioning && <div className="theme-flash" aria-hidden="true" />}

      <ScrollProgress />
      <Cursor />
      <ScrollWalker />

      <Nav dark={dark} toggleDark={toggleDark} palette={palette} setPalette={setPalette} />

      <main id="main-content">
        <Hero dark={dark} hasSavedTheme={hasSavedTheme} onSkyThemeChange={handleSkyThemeChange} />
        <div className="post-hero-content">
          <hr className="divider" />
          <Now />
          <hr className="divider" />
          <Timeline />
          <hr className="divider" />
          <PlayerStats />
          <hr className="divider" />
          <Projects />
          <hr className="divider" />
          <Research />
          <hr className="divider" />
          <Skills />
          <hr className="divider" />
          <Contact />
        </div>
      </main>
      <Footer />

      <ErrorBoundary variant="modal" onReset={closeAllModals}>
        <Suspense fallback={null}>
          <WhackABug active={wabActive} onClose={() => setWabActive(false)} />
        </Suspense>
      </ErrorBoundary>
      <AchievementToast />

      <CoinDisplay />

      {termOpen && <Terminal onClose={() => setTermOpen(false)} />}
      <button
        type="button"
        className="terminal-toggle"
        onClick={() => setTermOpen(t => !t)}
        aria-label="Toggle interactive terminal"
        aria-expanded={termOpen}
      >
        {termOpen ? '✕ TERM' : '>_ TERM'}
      </button>

      {/* Games & Utilities */}
      <ErrorBoundary variant="modal" onReset={closeAllModals}>
        <Suspense fallback={null}>
          {snakeOpen    && <SnakeGame     onClose={() => setSnakeOpen(false)}    />}
          {quizOpen     && <QuizGame      onClose={() => setQuizOpen(false)}     />}
          {rpgOpen      && <RpgGame       onClose={() => setRpgOpen(false)}      />}
          {guestOpen    && <Guestbook     onClose={() => setGuestOpen(false)}    />}
          {game2048Open && <Game2048      onClose={() => setGame2048Open(false)} />}
          {breakoutOpen && <BreakoutGame  onClose={() => setBreakoutOpen(false)} />}
          {invadersOpen && <SpaceInvaders onClose={() => setInvadersOpen(false)} />}
          {typerOpen    && <CodeTyper     onClose={() => setTyperOpen(false)}    />}
          {scoresOpen   && <Leaderboard   onClose={() => setScoresOpen(false)}   />}
          {shopOpen     && <CoinShop      onClose={() => setShopOpen(false)}     />}
        </Suspense>
      </ErrorBoundary>

      <HireMeXP />

      {/* Game launcher — collapsible */}
      <div className="game-launcher-stack">
        {launcherOpen && (
          <div id="game-launcher-panel" className="launcher-panel">
            <button
              type="button"
              className={`snake-launcher${konamiOn ? ' konami-active' : ''}`}
              onClick={() => setSnakeOpen(true)}
              title="Play Snake (earn coins)"
            >◆ SNAKE</button>
            <button
              type="button"
              className="snake-launcher"
              onClick={() => setQuizOpen(true)}
              title="Trivia quiz (earn coins)"
            >? QUIZ</button>
            <button
              type="button"
              className="snake-launcher"
              onClick={() => setRpgOpen(true)}
              title="RPG battle (earn coins)"
            >⚔ RPG</button>
            <button
              type="button"
              className={`snake-launcher${wabActive ? ' konami-active' : ''}`}
              aria-pressed={wabActive}
              onClick={() => setWabActive(a => !a)}
              title="Whack-a-Bug! (earn 3 coins per squash)"
            >🕷 BUGS</button>
            <button type="button" className="snake-launcher" onClick={() => setGuestOpen(true)}>✉ BOOK</button>
            <button type="button" className="snake-launcher" onClick={() => setGame2048Open(true)}>◈ 2048</button>
            <button type="button" className="snake-launcher" onClick={() => setBreakoutOpen(true)}>▦ BREAK</button>
            <button type="button" className="snake-launcher" onClick={() => setTyperOpen(true)}>⌨ TYPE</button>
            <button type="button" className="snake-launcher" onClick={() => setInvadersOpen(true)}>👾 INVADE</button>
            <button type="button" className="snake-launcher" onClick={() => setScoresOpen(true)}>⬛ SCORES</button>
            <button type="button" className="snake-launcher" onClick={() => setShopOpen(true)}>☆ SHOP</button>
          </div>
        )}
        <button
          type="button"
          className={`launcher-toggle${launcherOpen ? ' open' : ''}`}
          aria-expanded={launcherOpen}
          aria-controls="game-launcher-panel"
          onClick={() => setLauncherOpen(o => !o)}
          title={launcherOpen ? 'Close menu' : 'Games & Shop'}
        >{launcherOpen ? '✕ CLOSE' : '◈ GAMES'}</button>
      </div>
    </>
  )
}
