import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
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
import ScrollWalker from './components/ScrollWalker'
import PlayerStats from './components/PlayerStats'
import CoinDisplay from './components/CoinDisplay'
import HireMeXP from './components/HireMeXP'
import ErrorBoundary from './components/ErrorBoundary'
import SkinPreviewBar from './components/SkinPreviewBar'
import { useTheme } from './theme/ThemeContext'
import { useKonami } from './hooks/useKonami'
import { useRoleLens } from './hooks/useRoleLens'
import { hasOpenModal } from './hooks/useModalA11y'
import { addCoins } from './utils/coins'
import { startAmbient, stopAmbient } from './utils/sound'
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
const DisplayProperties = lazy(() => import('./components/DisplayProperties'))
const ShortcutOverlay   = lazy(() => import('./components/ShortcutOverlay'))
const OplexaRouterDemo  = lazy(() => import('./components/demos/OplexaRouterDemo'))
const SamplQstDemo      = lazy(() => import('./components/demos/SamplQstDemo'))
const SecRagDemo        = lazy(() => import('./components/demos/SecRagDemo'))
const AnandAmp          = lazy(() => import('./components/AnandAmp'))
const CartridgeShelf    = lazy(() => import('./components/CartridgeShelf'))
const DesktopShell      = lazy(() => import('./components/os/DesktopShell'))

export default function App() {
  const { cleanMode, transitioning } = useTheme()
  const { roleId, lens, setRoleId } = useRoleLens()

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
  const [displayTab, setDisplayTab]   = useState(null) // null | 'skin' | 'accent' | 'fx'
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [activeDemo, setActiveDemo]   = useState(null) // null | 'oplexa' | 'sampl' | 'sec-rag'
  const [shelfOpen, setShelfOpen]     = useState(false)
  const [ampOpen, setAmpOpen]         = useState(false)
  const [osOpen, setOsOpen]           = useState(false)
  const [musicOn, setMusicOn]         = useState(false)
  const [launcherOpen, setLauncherOpen] = useState(false)
  const [konamiOn, setKonamiOn]   = useState(false)

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) stopAmbient()
      else if (musicOn) startAmbient()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      stopAmbient()
    }
  }, [musicOn])

  const handleToggleMusic = useCallback(() => {
    setMusicOn(prev => {
      const next = !prev
      if (next) { startAmbient(); setAmpOpen(true) }
      else stopAmbient()
      storageSet('ambient-music', next ? 'on' : 'off')
      return next
    })
  }, [])

  // Stop ambient music and close AnandAmp when entering Recruiter Clean Mode
  useEffect(() => {
    if (cleanMode) {
      stopAmbient()
      setMusicOn(false)
      setAmpOpen(false)
      setOsOpen(false)
    }
  }, [cleanMode])

  const handleBootDone = useCallback(() => {
    sessionSet('booted', 'true')
    setBooted(true)
  }, [])

  useEffect(() => {
    if (storageGet('first-visit-gift')) return
    const t = setTimeout(() => {
      if (storageGet('first-visit-gift')) return
      storageSet('first-visit-gift', 'true')
      addCoins(10)
    }, 2500)
    return () => clearTimeout(t)
  }, [])

  const konamiTimerRef = useRef(null)

  useEffect(() => () => {
    clearTimeout(konamiTimerRef.current)
    document.documentElement.classList.remove('konami')
  }, [])

  const activateKonami = useCallback(() => {
    addCoins(50)
    setKonamiOn(true)
    document.documentElement.classList.add('konami')
    clearTimeout(konamiTimerRef.current)
    konamiTimerRef.current = setTimeout(() => {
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
      setDisplayTab(null)
      setShortcutsOpen(false)
      setActiveDemo(null)
      setShelfOpen(false)
      setOsOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Global keyboard shortcuts (?, T / `, D) — disabled while typing or when any modal is open
  useEffect(() => {
    const onShortcut = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const tag = e.target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return
      if (hasOpenModal()) return

      if (e.key === '?') {
        e.preventDefault()
        setShortcutsOpen(o => !o)
      } else if ((e.key === 't' || e.key === 'T' || e.key === '`') && !cleanMode) {
        e.preventDefault()
        setTermOpen(o => !o)
      } else if (e.key === 'd' || e.key === 'D') {
        e.preventDefault()
        setDisplayTab(tab => (tab ? null : 'skin'))
      } else if ((e.key === 'o' || e.key === 'O') && !cleanMode) {
        e.preventDefault()
        setOsOpen(o => !o)
      }
    }
    window.addEventListener('keydown', onShortcut)
    return () => window.removeEventListener('keydown', onShortcut)
  }, [cleanMode])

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
    setDisplayTab(null)
    setShortcutsOpen(false)
    setActiveDemo(null)
    setShelfOpen(false)
    setOsOpen(false)
    setWabActive(false)
  }, [])

  return (
    <>
      <a href="#main-content" className="skip-link">Skip to content</a>

      {!booted && !cleanMode && <BootSequence onDone={handleBootDone} />}
      {transitioning && <div className="theme-flash" aria-hidden="true" />}
      <div className="fx-crt-overlay" aria-hidden="true" />

      <ScrollProgress />
      <Cursor />
      <ScrollWalker />

      <Nav
        onOpenDisplay={(tab = 'skin') => setDisplayTab(tab)}
        musicOn={musicOn}
        onToggleMusic={handleToggleMusic}
      />

      <main id="main-content">
        <Hero />
        <div className="post-hero-content">
          <hr className="divider" />
          <Now />
          <hr className="divider" />
          <Timeline />
          <hr className="divider" />
          <PlayerStats />
          <hr className="divider" />
          <Projects roleId={roleId} lens={lens} onSelectRole={setRoleId} onLaunchDemo={setActiveDemo} />
          <hr className="divider" />
          <Research onLaunchDemo={setActiveDemo} />
          <hr className="divider" />
          <Skills roleId={roleId} />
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

      {termOpen && (
        <Terminal
          onClose={() => setTermOpen(false)}
          onLaunchApp={(app) => {
            if (app === 'os' && !cleanMode) { setTermOpen(false); setOsOpen(true) }
            else if (app === 'amp' && !cleanMode) setAmpOpen(o => !o)
            else if (app === 'shelf') setShelfOpen(true)
          }}
        />
      )}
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
          {displayTab   && (
            <DisplayProperties
              initialTab={displayTab}
              musicOn={musicOn}
              onToggleMusic={handleToggleMusic}
              onClose={() => setDisplayTab(null)}
            />
          )}
          {shortcutsOpen && (
            <ShortcutOverlay
              onClose={() => setShortcutsOpen(false)}
              onOpenTerminal={() => !cleanMode && setTermOpen(true)}
              onOpenDisplay={() => setDisplayTab('skin')}
            />
          )}
          {activeDemo === 'oplexa'  && <OplexaRouterDemo onClose={() => setActiveDemo(null)} />}
          {activeDemo === 'sampl'   && <SamplQstDemo     onClose={() => setActiveDemo(null)} />}
          {activeDemo === 'sec-rag' && <SecRagDemo       onClose={() => setActiveDemo(null)} />}
          {shelfOpen && <CartridgeShelf onClose={() => setShelfOpen(false)} />}
          {osOpen && !cleanMode && (
            <DesktopShell
              onClose={() => setOsOpen(false)}
              onOpenTerminal={() => { setOsOpen(false); setTermOpen(true) }}
              onOpenDisplay={() => { setOsOpen(false); setDisplayTab('skin') }}
              onLaunchDemo={(id) => { setOsOpen(false); setActiveDemo(id) }}
            />
          )}
          {ampOpen && !cleanMode && (
            <AnandAmp
              musicOn={musicOn}
              onToggleMusic={handleToggleMusic}
              onClose={() => setAmpOpen(false)}
            />
          )}
        </Suspense>
      </ErrorBoundary>

      <SkinPreviewBar />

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
            <button type="button" className="snake-launcher" onClick={() => setShelfOpen(true)}>🎮 SHELF</button>
            <button type="button" className="snake-launcher" onClick={() => setAmpOpen(o => !o)}>♪ AMP</button>
            <button type="button" className="snake-launcher" onClick={() => setOsOpen(true)}>⊞ OS MODE</button>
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
