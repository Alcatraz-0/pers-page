import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import Nav from './components/Nav'
import Hero from './components/Hero'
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
import CursorSparkle from './components/CursorSparkle'
import ScrollWalker from './components/ScrollWalker'
import PlayerStats from './components/PlayerStats'
import CoinDisplay from './components/CoinDisplay'
import HireMeXP from './components/HireMeXP'
import { useKonami } from './hooks/useKonami'
import { addCoins } from './utils/coins'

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

export default function App() {
  const [dark, setDark] = useState(() => localStorage.getItem('theme') === 'dark')
  const [lightPalette, setLightPalette] = useState(
    () => localStorage.getItem('palette-light') || 'seafoam'
  )
  const [darkPalette, setDarkPalette] = useState(
    () => localStorage.getItem('palette-dark') || 'ocean'
  )
  const [booted, setBooted]       = useState(() => sessionStorage.getItem('booted') === 'true')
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

  const palette = dark ? darkPalette : lightPalette

  const setPalette = (id) => {
    if (dark) { setDarkPalette(id);  localStorage.setItem('palette-dark',  id) }
    else      { setLightPalette(id); localStorage.setItem('palette-light', id) }
  }

  const handleBootDone = () => {
    sessionStorage.setItem('booted', 'true')
    setBooted(true)
  }

  const toggleDark = () => {
    setTransitioning(true)
    setTimeout(() => {
      setDark(d => !d)
      setTransitioning(false)
    }, 180)
  }

  useEffect(() => {
    const next = dark ? 'dark' : 'light'
    if (document.documentElement.getAttribute('data-theme') !== next) {
      document.documentElement.setAttribute('data-theme', next)
    }
    localStorage.setItem('theme', next)
  }, [dark])

  // Keep App dark state in sync when Hero adjusts data-theme from sky time-of-day
  useEffect(() => {
    const obs = new MutationObserver(() => {
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark'
      setDark(prev => (prev === isDark ? prev : isDark))
    })
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => obs.disconnect()
  }, [])

  useEffect(() => {
    document.documentElement.setAttribute('data-palette', palette)
  }, [palette])

  useEffect(() => {
    if (!localStorage.getItem('first-visit-gift')) {
      localStorage.setItem('first-visit-gift', 'true')
      setTimeout(() => addCoins(10), 2500)
    }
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

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setTermOpen(false)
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
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <>
      {!booted && <BootSequence onDone={handleBootDone} />}
      {transitioning && <div className="theme-flash" />}

      <ScrollProgress />
      <Cursor />
      <CursorSparkle />
      <ScrollWalker />

      <Nav dark={dark} setDark={toggleDark} palette={palette} setPalette={setPalette} />

      <Hero />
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
        <Footer />
      </div>

      <Suspense fallback={null}>
        <WhackABug active={wabActive} />
      </Suspense>
      <AchievementToast />

      <CoinDisplay />

      {termOpen && <Terminal onClose={() => setTermOpen(false)} />}
      <button
        className="terminal-toggle"
        onClick={() => setTermOpen(t => !t)}
        aria-label="Toggle terminal"
      >
        {termOpen ? '✕ TERM' : '>_ TERM'}
      </button>

      {/* Games */}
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

      <HireMeXP />

      {/* Game launcher — collapsible */}
      <div className="game-launcher-stack">
        {launcherOpen && (
          <div className="launcher-panel">
            <button
              className={`snake-launcher${konamiOn ? ' konami-active' : ''}`}
              onClick={() => setSnakeOpen(true)}
              title="Play Snake (earn coins)"
            >◆ SNAKE</button>
            <button
              className="snake-launcher"
              onClick={() => setQuizOpen(true)}
              title="Trivia quiz (earn coins)"
            >? QUIZ</button>
            <button
              className="snake-launcher"
              onClick={() => setRpgOpen(true)}
              title="RPG battle (earn coins)"
            >⚔ RPG</button>
            <button
              className={`snake-launcher${wabActive ? ' konami-active' : ''}`}
              onClick={() => setWabActive(a => !a)}
              title="Whack-a-Bug! (earn 3 coins per squash)"
            >🕷 BUGS</button>
            <button className="snake-launcher" onClick={() => setGuestOpen(true)}>✉ BOOK</button>
            <button className="snake-launcher" onClick={() => setGame2048Open(true)}>◈ 2048</button>
            <button className="snake-launcher" onClick={() => setBreakoutOpen(true)}>▦ BREAK</button>
            <button className="snake-launcher" onClick={() => setTyperOpen(true)}>⌨ TYPE</button>
            <button className="snake-launcher" onClick={() => setInvadersOpen(true)}>👾 INVADE</button>
            <button className="snake-launcher" onClick={() => setScoresOpen(true)}>⬛ SCORES</button>
            <button className="snake-launcher" onClick={() => setShopOpen(true)}>☆ SHOP</button>
          </div>
        )}
        <button
          className={`launcher-toggle${launcherOpen ? ' open' : ''}`}
          onClick={() => setLauncherOpen(o => !o)}
          title={launcherOpen ? 'Close menu' : 'Games & Shop'}
        >{launcherOpen ? '✕ CLOSE' : '◈ GAMES'}</button>
      </div>
    </>
  )
}
