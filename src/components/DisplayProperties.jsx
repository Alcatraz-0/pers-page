import { useEffect, useRef, useState } from 'react'
import { useModalA11y } from '../hooks/useModalA11y'
import { useTheme } from '../theme/ThemeContext'
import {
  SKINS, SKIN_IDS, FREE_SKIN_IDS,
  PALETTES, MIXABLE_PALETTE_IDS, FREE_PALETTE_IDS,
  SKY_STATES,
} from '../theme/registry'
import { contrastRatio, autoFixToAA } from '../theme/contrast'
import { WEATHER_MODES } from '../theme/solarSky'
import { getCoins } from '../utils/coins'
import { playBlip, playClick, playSuccess, playUnlockChime } from '../utils/sound'

const TABS = [
  { id: 'skin',   label: 'WORLD SKIN' },
  { id: 'accent', label: 'ACCENT & SKY' },
  { id: 'fx',     label: 'DISPLAY FX' },
]

const SCANLINE_OPTIONS = [
  { id: 'auto',   label: 'AUTO' },
  { id: 'off',    label: 'OFF' },
  { id: 'subtle', label: 'SUBTLE' },
  { id: 'retro',  label: 'RETRO' },
]

function MiniCrtPreview({ skinLabel, modeLabel, skyLabel, scanlines }) {
  return (
    <div className="dp-crt-wrap" aria-hidden="true">
      <div className="dp-crt-bezel">
        <div className="dp-crt-screen">
          <div className="dp-mini-titlebar">
            <span>Anand_OS.exe</span>
            <span className="dp-mini-dots">▪ ▪ ✕</span>
          </div>
          <div className="dp-mini-sky" />
          <div className="dp-mini-surface">
            <div className="dp-mini-card">
              <div className="dp-mini-heading">ANAND MEENA</div>
              <div className="dp-mini-body">DM Sans body · AA ≥ 4.5:1</div>
              <div className="dp-mini-pills">
                <span className="dp-mini-btn">PRIMARY</span>
                <span className="dp-mini-badge">TAG</span>
              </div>
            </div>
          </div>
          {scanlines !== 'off' && <div className="dp-mini-scanlines" />}
        </div>
      </div>
      <div className="dp-crt-stand" />
      <div className="dp-crt-caption">
        {skinLabel} · {modeLabel} · {skyLabel}
      </div>
    </div>
  )
}

export default function DisplayProperties({
  initialTab = 'skin',
  onClose,
  musicOn = false,
  onToggleMusic,
}) {
  const modalRef = useRef(null)
  const tabRefs = useRef([])
  useModalA11y(modalRef, onClose)

  const {
    persisted,
    resolved,
    preview,
    unlockedSkins,
    unlockedPalettes,
    reducedMotion,
    cleanMode,
    setSkin,
    setPalette,
    setSky,
    setSkyAuto,
    setScanlines,
    setTexture,
    setSfx,
    setCleanMode,
    startPreview,
    cancelPreview,
    resetClassic,
    purchaseSkin,
    purchasePalette,
    customAccent,
    setCustomAccent,
    clearCustomAccent,
    weatherOverride,
    setWeatherOverride,
    bloomFx,
    setBloomFx,
    getShareUrl,
  } = useTheme()

  const [activeTab, setActiveTab] = useState(
    TABS.some(t => t.id === initialTab) ? initialTab : 'skin'
  )
  const [coins, setCoins] = useState(getCoins)
  const activePalTone = PALETTES[resolved.effectivePalette]?.[resolved.effectiveMode] ?? PALETTES.seafoam.light
  const [draftC1, setDraftC1] = useState(() => customAccent?.c1 || activePalTone.c1)
  const [draftC2, setDraftC2] = useState(() => customAccent?.c2 || activePalTone.c2)
  const [shareCopied, setShareCopied] = useState(false)

  useEffect(() => {
    if (customAccent) {
      setDraftC1(customAccent.c1)
      setDraftC2(customAccent.c2)
    } else {
      const tone = PALETTES[resolved.effectivePalette]?.[resolved.effectiveMode]
      if (tone) { setDraftC1(tone.c1); setDraftC2(tone.c2) }
    }
  }, [customAccent, resolved.effectivePalette, resolved.effectiveMode])

  useEffect(() => {
    const sync = (e) => setCoins(typeof e.detail === 'number' ? e.detail : getCoins())
    window.addEventListener('coins-update', sync)
    return () => window.removeEventListener('coins-update', sync)
  }, [])

  const onTabKeyDown = (e, idx) => {
    let next = -1
    if (e.key === 'ArrowRight') next = (idx + 1) % TABS.length
    else if (e.key === 'ArrowLeft') next = (idx - 1 + TABS.length) % TABS.length
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = TABS.length - 1
    if (next === -1) return
    e.preventDefault()
    setActiveTab(TABS[next].id)
    tabRefs.current[next]?.focus()
  }

  const activeSkinSpec = SKINS[resolved.activeSkinId] ?? SKINS.classic
  const activeSkySpec = SKY_STATES.find(s => s.id === resolved.skyId) ?? SKY_STATES[0]

  const handleBuySkin = (id) => {
    const res = purchaseSkin(id)
    if (res.ok) {
      setCoins(res.balance)
      playUnlockChime()
    } else {
      setCoins(getCoins())
      playBlip(200)
    }
  }

  const handleBuyPalette = (id) => {
    const res = purchasePalette(id)
    if (res.ok) {
      setCoins(res.balance)
      setPalette(id)
      playSuccess()
    } else {
      setCoins(getCoins())
      playBlip(200)
    }
  }

  const paletteIds = activeSkinSpec.palettePolicy === 'mixable'
    ? MIXABLE_PALETTE_IDS
    : (activeSkinSpec.palettePolicy === 'curated' ? activeSkinSpec.allowedPalettes : [])

  const isPaletteOwned = (id) => {
    if (resolved.activeSkinId === 'crt') return true
    if (resolved.activeSkinId === 'synthwave' && (id === 'synthwave' || id === 'cyberpunk')) return true
    return FREE_PALETTE_IDS.includes(id) || unlockedPalettes.includes(id)
  }

  return (
    <div className="w98-dialog-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
      <div
        ref={modalRef}
        className="w98-dialog dp-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dp-dialog-title"
        tabIndex={-1}
      >
        <div className="w98-dialog-titlebar">
          <span className="w98-dialog-icon" aria-hidden="true">🎨</span>
          <span id="dp-dialog-title" className="w98-dialog-title">Display Properties</span>
          <button
            type="button"
            className="w98-ctrl w98-close-sm"
            onClick={onClose}
            aria-label="Close Display Properties"
          >✕</button>
        </div>

        <div className="w98-dialog-body dp-body">
          <MiniCrtPreview
            skinLabel={activeSkinSpec.shortLabel}
            modeLabel={resolved.effectiveMode.toUpperCase()}
            skyLabel={activeSkySpec.label}
            scanlines={resolved.effectiveScanlines}
          />

          <div className="dp-tabs" role="tablist" aria-label="Display Properties sections">
            {TABS.map((t, i) => (
              <button
                key={t.id}
                ref={el => { tabRefs.current[i] = el }}
                id={`dp-tab-${t.id}`}
                type="button"
                role="tab"
                className={`dp-tab${activeTab === t.id ? ' active' : ''}`}
                aria-selected={activeTab === t.id}
                aria-controls={`dp-panel-${t.id}`}
                tabIndex={activeTab === t.id ? 0 : -1}
                onClick={() => { playClick(); setActiveTab(t.id) }}
                onKeyDown={e => onTabKeyDown(e, i)}
              >
                {t.label}
              </button>
            ))}
          </div>

          {activeTab === 'skin' && (
            <div
              id="dp-panel-skin"
              role="tabpanel"
              aria-labelledby="dp-tab-skin"
              className="dp-panel"
            >
              <div className="dp-meta-row">
                <span className="dp-balance">★ {coins} COINS</span>
                {preview && (
                  <button type="button" className="dp-mini-action" onClick={() => { playClick(); cancelPreview() }}>
                    REVERT ({preview.remainingSec}s)
                  </button>
                )}
              </div>

              <div className="dp-skin-grid">
                {SKIN_IDS.map(id => {
                  const s = SKINS[id]
                  const owned = FREE_SKIN_IDS.includes(id) || unlockedSkins.includes(id)
                  const isActive = resolved.activeSkinId === id && !preview
                  const isPreviewing = preview?.skin === id
                  const modeTag = s.modes.length === 2 ? 'LIGHT / DARK' : (s.id === 'dmg' ? '4-TONE LCD' : 'DARK ONLY')

                  return (
                    <div key={id} className={`dp-skin-card${isActive || isPreviewing ? ' active' : ''}`}>
                      <div className="dp-skin-swatches" aria-hidden="true">
                        {s.previewSwatches.map((hex, idx) => (
                          <span key={idx} style={{ background: hex }} />
                        ))}
                      </div>
                      <div className="dp-skin-info">
                        <div className="dp-skin-name">
                          <span>{s.label}</span>
                          <span className="dp-skin-mode">{modeTag}</span>
                        </div>
                        <p className="dp-skin-desc">{s.desc}</p>
                      </div>
                      <div className="dp-skin-actions">
                        {owned ? (
                          isActive
                            ? <span className="shop-owned">✓ ACTIVE</span>
                            : <button type="button" className="dp-btn" onClick={() => { playClick(); setSkin(id) }}>EQUIP</button>
                        ) : (
                          <>
                            <button
                              type="button"
                              className="dp-btn"
                              onClick={() => { playClick(); startPreview(id) }}
                            >
                              {isPreviewing ? `PREVIEW ${preview.remainingSec}s` : 'PREVIEW 10s'}
                            </button>
                            <button
                              type="button"
                              className="shop-buy-btn"
                              disabled={coins < s.cost}
                              onClick={() => handleBuySkin(id)}
                            >
                              {s.cost}★
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {activeTab === 'accent' && (
            <div
              id="dp-panel-accent"
              role="tabpanel"
              aria-labelledby="dp-tab-accent"
              className="dp-panel"
            >
              <p className="dp-section-label">
                ACCENT PALETTE — {activeSkinSpec.shortLabel} ({resolved.effectiveMode.toUpperCase()})
              </p>

              {activeSkinSpec.palettePolicy === 'locked' ? (
                <div className="dp-note-box">
                  <strong>{activeSkinSpec.label}</strong> locks its authentic 4-tone olive LCD palette
                  for true handheld contrast. Switch to <strong>CLASSIC</strong> or <strong>BLUEPRINT</strong> to mix all 12 palettes.
                </div>
              ) : (
                <div className="dp-palette-grid">
                  {paletteIds.map(id => {
                    const p = PALETTES[id]
                    const tone = p[resolved.effectiveMode]
                    const owned = isPaletteOwned(id)
                    const active = resolved.effectivePalette === id
                    return (
                      <div key={id} className={`dp-pal-card${active ? ' active' : ''}`}>
                        <span
                          className="dp-pal-chip"
                          style={{ background: `linear-gradient(135deg, ${tone.c1} 50%, ${tone.c2} 50%)` }}
                          aria-hidden="true"
                        />
                        <span className="dp-pal-name">{p.label}</span>
                        <span className="dp-aa-badge" title="WCAG AA verified">AA ✓</span>
                        {owned ? (
                          <button
                            type="button"
                            className="dp-btn"
                            aria-pressed={active}
                            onClick={() => { playClick(); setPalette(id) }}
                          >
                            {active ? 'ON' : 'USE'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="shop-buy-btn"
                            disabled={coins < p.cost}
                            onClick={() => handleBuyPalette(id)}
                          >
                            {p.cost}★
                          </button>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}

              <div className="dp-sky-head">
                <p className="dp-section-label">SKY ATMOSPHERE</p>
                <button
                  type="button"
                  className={`dp-btn${persisted.skyAuto ? ' dp-btn-on' : ''}`}
                  aria-pressed={persisted.skyAuto}
                  onClick={() => { playClick(); setSkyAuto(!persisted.skyAuto) }}
                >
                  AUTO CLOCK: {persisted.skyAuto ? 'ON' : 'OFF'}
                </button>
              </div>
              <div className="dp-sky-grid">
                {SKY_STATES.map(s => (
                  <button
                    key={s.id}
                    type="button"
                    className={`dp-sky-btn${resolved.skyId === s.id ? ' active' : ''}`}
                    aria-pressed={resolved.skyId === s.id}
                    onClick={() => { playClick(); setSky(s.id) }}
                  >
                    <span aria-hidden="true">{s.icon}</span>
                    <span>{s.label}</span>
                  </button>
                ))}
              </div>

              {activeSkinSpec.palettePolicy === 'mixable' && (() => {
                const surf = activeSkinSpec.surfaces[resolved.effectiveMode]
                const bgs = [surf.bg, surf.cardBg]
                const r1 = Math.min(contrastRatio(draftC1, surf.bg), contrastRatio(draftC1, surf.cardBg))
                const r2 = Math.min(contrastRatio(draftC2, surf.bg), contrastRatio(draftC2, surf.cardBg))
                const aaOk = r1 >= 4.5 && r2 >= 4.5
                return (
                  <div className="dp-custom-box">
                    <p className="dp-section-label">CUSTOM ACCENT STUDIO (LIVE WCAG AA GATE)</p>
                    <div className="dp-color-row">
                      <label className="dp-color-field">
                        <span>PRIMARY</span>
                        <input type="color" value={draftC1} onChange={e => setDraftC1(e.target.value)} aria-label="Custom primary accent color" />
                        <span className={r1 >= 4.5 ? 'dp-aa-badge' : 'dp-aa-fail'}>
                          {r1.toFixed(1)}:1 {r1 >= 4.5 ? 'AA ✓' : 'FAIL'}
                        </span>
                      </label>
                      <label className="dp-color-field">
                        <span>SECONDARY</span>
                        <input type="color" value={draftC2} onChange={e => setDraftC2(e.target.value)} aria-label="Custom secondary accent color" />
                        <span className={r2 >= 4.5 ? 'dp-aa-badge' : 'dp-aa-fail'}>
                          {r2.toFixed(1)}:1 {r2 >= 4.5 ? 'AA ✓' : 'FAIL'}
                        </span>
                      </label>
                    </div>
                    <div className="dp-custom-actions">
                      {!aaOk && (
                        <button
                          type="button"
                          className="dp-btn"
                          onClick={() => {
                            playClick()
                            setDraftC1(autoFixToAA(draftC1, bgs, 4.6))
                            setDraftC2(autoFixToAA(draftC2, bgs, 4.6))
                          }}
                        >
                          AUTO-FIX TO AA
                        </button>
                      )}
                      <button
                        type="button"
                        className="shop-buy-btn"
                        disabled={!aaOk}
                        onClick={() => { playSuccess(); setCustomAccent(draftC1, draftC2) }}
                      >
                        APPLY CUSTOM
                      </button>
                      {customAccent && (
                        <button type="button" className="dp-btn" onClick={() => { playClick(); clearCustomAccent() }}>
                          CLEAR
                        </button>
                      )}
                      <button
                        type="button"
                        className="dp-btn"
                        onClick={() => {
                          playClick()
                          const url = getShareUrl()
                          try { navigator.clipboard?.writeText(url) } catch { /* ignore */ }
                          try { window.history.replaceState({}, '', url) } catch { /* ignore */ }
                          setShareCopied(true)
                          setTimeout(() => setShareCopied(false), 2000)
                        }}
                      >
                        {shareCopied ? '✓ LINK COPIED' : 'SHARE #THEME'}
                      </button>
                    </div>
                  </div>
                )
              })()}
            </div>
          )}

          {activeTab === 'fx' && (
            <div
              id="dp-panel-fx"
              role="tabpanel"
              aria-labelledby="dp-tab-fx"
              className="dp-panel"
            >
              <div className="dp-fx-row">
                <div>
                  <div className="dp-fx-title">CRT SCANLINES</div>
                  <div className="dp-fx-desc">
                    {reducedMotion
                      ? 'Disabled automatically while prefers-reduced-motion is active.'
                      : `Auto uses Subtle on CRT and Off elsewhere (active: ${resolved.effectiveScanlines.toUpperCase()}).`}
                  </div>
                </div>
                <div className="dp-seg-group" role="group" aria-label="CRT scanline intensity">
                  {SCANLINE_OPTIONS.map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`dp-btn${persisted.fx.scanlines === opt.id ? ' dp-btn-on' : ''}`}
                      aria-pressed={persisted.fx.scanlines === opt.id}
                      onClick={() => { playClick(); setScanlines(opt.id) }}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="dp-fx-row">
                <div>
                  <div className="dp-fx-title">SURFACE TEXTURE</div>
                  <div className="dp-fx-desc">Blueprint 24px drafting grid and DMG LCD dot matrix.</div>
                </div>
                <button
                  type="button"
                  className={`dp-btn${persisted.fx.texture ? ' dp-btn-on' : ''}`}
                  aria-pressed={persisted.fx.texture}
                  onClick={() => { playClick(); setTexture(!persisted.fx.texture) }}
                >
                  {persisted.fx.texture ? 'ON' : 'OFF'}
                </button>
              </div>

              <div className="dp-fx-row">
                <div>
                  <div className="dp-fx-title">UI SOUND EFFECTS</div>
                  <div className="dp-fx-desc">Synthesized clicks, coins, and arcade blips.</div>
                </div>
                <button
                  type="button"
                  className={`dp-btn${persisted.fx.sfx !== false ? ' dp-btn-on' : ''}`}
                  aria-pressed={persisted.fx.sfx !== false}
                  onClick={() => setSfx(persisted.fx.sfx === false)}
                >
                  {persisted.fx.sfx !== false ? 'ON' : 'OFF'}
                </button>
              </div>

              <div className="dp-fx-row">
                <div>
                  <div className="dp-fx-title">PHOSPHOR BLOOM</div>
                  <div className="dp-fx-desc">Subtle retro CRT/synth accent glow (disabled under reduced motion).</div>
                </div>
                <button
                  type="button"
                  className={`dp-btn${bloomFx ? ' dp-btn-on' : ''}`}
                  aria-pressed={bloomFx}
                  onClick={() => { playClick(); setBloomFx(v => !v) }}
                >
                  {bloomFx ? 'ON' : 'OFF'}
                </button>
              </div>

              <div className="dp-fx-row">
                <div>
                  <div className="dp-fx-title">WORLD WEATHER FX</div>
                  <div className="dp-fx-desc">Override footer sky atmosphere (snow, aurora, petals, rain, fireflies).</div>
                </div>
                <div className="dp-seg-group" role="group" aria-label="World weather mode">
                  {WEATHER_MODES.map(w => (
                    <button
                      key={w.id}
                      type="button"
                      className={`dp-btn${weatherOverride === w.id ? ' dp-btn-on' : ''}`}
                      aria-pressed={weatherOverride === w.id}
                      onClick={() => { playClick(); setWeatherOverride(w.id) }}
                    >
                      {w.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="dp-fx-row">
                <div>
                  <div className="dp-fx-title">AMBIENT MUSIC</div>
                  <div className="dp-fx-desc">Opt-in procedural soundtrack paired to active skin &amp; sky.</div>
                </div>
                <button
                  type="button"
                  className={`dp-btn${musicOn ? ' dp-btn-on' : ''}`}
                  aria-pressed={musicOn}
                  onClick={() => { playClick(); onToggleMusic?.() }}
                >
                  {musicOn ? '♪ ON' : '♩ OFF'}
                </button>
              </div>

              <div className="dp-fx-row">
                <div>
                  <div className="dp-fx-title">RECRUITER CLEAN MODE</div>
                  <div className="dp-fx-desc">Hide arcade HUDs, walker, trails &amp; stylized skins (also via ?clean=1).</div>
                </div>
                <button
                  type="button"
                  className={`dp-btn${cleanMode ? ' dp-btn-on' : ''}`}
                  aria-pressed={cleanMode}
                  onClick={() => { playClick(); setCleanMode(!cleanMode) }}
                >
                  {cleanMode ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="w98-dialog-footer dp-footer">
          <button type="button" className="w98-btn-ok dp-btn-reset" onClick={() => { playClick(); resetClassic() }}>
            RESET CLASSIC
          </button>
          <button type="button" className="w98-btn-ok" data-modal-initial onClick={onClose}>
            CLOSE
          </button>
        </div>
      </div>
    </div>
  )
}
