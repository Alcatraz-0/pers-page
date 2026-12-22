import { useEffect, useRef, useState } from 'react'
import { useModalA11y } from '../hooks/useModalA11y'
import { useTheme } from '../theme/ThemeContext'
import {
  SKINS, LOCKED_SKIN_IDS,
  PALETTES, LOCKED_PALETTE_IDS,
  UPGRADES,
} from '../theme/registry'
import { getCoins, spendCoins } from '../utils/coins'
import {
  COMPANIONS, getUnlockedCompanions, getActiveCompanion, setActiveCompanion, unlockCompanion,
} from '../utils/companions'
import { playBlip, playClick, playSuccess, playUnlockChime } from '../utils/sound'
import { storageGet, storageSet } from '../utils/storage'

export default function CoinShop({ onClose }) {
  const modalRef = useRef(null)
  useModalA11y(modalRef, onClose)

  const {
    resolved,
    unlockedSkins,
    unlockedPalettes,
    setSkin,
    setPalette,
    purchaseSkin,
    purchasePalette,
  } = useTheme()

  const [coins, setCoins] = useState(getCoins)
  const [ownedUpgrades, setOwnedUpgrades] = useState(() =>
    UPGRADES.filter(u => storageGet(u.id) === '1').map(u => u.id)
  )
  const [ownedCompanions, setOwnedCompanions] = useState(getUnlockedCompanions)
  const [activeCompanion, setActiveCompanionState] = useState(getActiveCompanion)

  useEffect(() => {
    const sync = (e) => setCoins(typeof e.detail === 'number' ? e.detail : getCoins())
    window.addEventListener('coins-update', sync)
    return () => window.removeEventListener('coins-update', sync)
  }, [])

  const buySkin = (id) => {
    const res = purchaseSkin(id)
    if (res.ok) {
      setCoins(res.balance)
      playUnlockChime()
    } else {
      setCoins(getCoins())
      playBlip(200)
    }
  }

  const buyPalette = (id) => {
    const res = purchasePalette(id)
    if (res.ok) {
      setCoins(res.balance)
      playUnlockChime()
    } else {
      setCoins(getCoins())
      playBlip(200)
    }
  }

  const buyUpgrade = (upgrade) => {
    if (ownedUpgrades.includes(upgrade.id)) return
    const next = spendCoins(upgrade.cost)
    if (next === null) {
      setCoins(getCoins())
      playBlip(200)
      return
    }
    setCoins(next)
    storageSet(upgrade.id, '1')
    setOwnedUpgrades(prev => [...prev, upgrade.id])
    window.dispatchEvent(new CustomEvent('upgrade-unlocked', { detail: upgrade.id }))
    playSuccess()
  }

  const handleCompanion = (comp) => {
    const owned = comp.cost === 0 || ownedCompanions.includes(comp.id)
    if (owned) {
      if (setActiveCompanion(comp.id)) {
        setActiveCompanionState(comp.id)
        playClick()
      }
      return
    }
    const res = unlockCompanion(comp.id)
    if (res.ok) {
      setCoins(res.balance)
      setOwnedCompanions(res.unlocked)
      setActiveCompanion(comp.id)
      setActiveCompanionState(comp.id)
      playUnlockChime()
    } else {
      setCoins(getCoins())
      playBlip(200)
    }
  }

  return (
    <div className="w98-dialog-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
      <div
        ref={modalRef}
        className="w98-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="coinshop-title"
        tabIndex={-1}
      >
        <div className="w98-dialog-titlebar">
          <span id="coinshop-title" className="w98-dialog-title">☆ COIN SHOP</span>
          <button type="button" className="w98-ctrl w98-close-sm" onClick={onClose} aria-label="Close coin shop">✕</button>
        </div>

        <div className="w98-dialog-body" style={{ flexDirection: 'column', gap: '0.25rem' }}>
          <p style={{ fontFamily: 'var(--pixel)', fontSize: '0.69rem', color: 'var(--c1)' }}>
            ★ BALANCE: {coins} COINS
          </p>

          <p className="shop-section-title">WORLD SKINS</p>
          {LOCKED_SKIN_IDS.map(id => {
            const s = SKINS[id]
            const owned = unlockedSkins.includes(id)
            const active = resolved.activeSkinId === id
            return (
              <div key={id} className="shop-row">
                <span
                  className="shop-swatch"
                  style={{ background: `linear-gradient(135deg, ${s.previewSwatches[0]} 50%, ${s.previewSwatches[1]} 50%)` }}
                  aria-hidden="true"
                />
                <span style={{ fontFamily: 'var(--pixel)', fontSize: '0.69rem', flex: 1 }}>{s.shortLabel}</span>
                {owned ? (
                  active
                    ? <span className="shop-owned">✓ ACTIVE</span>
                    : <button type="button" className="dp-btn" onClick={() => setSkin(id)}>EQUIP</button>
                ) : (
                  <button
                    type="button"
                    className="shop-buy-btn"
                    disabled={coins < s.cost}
                    onClick={() => buySkin(id)}
                  >BUY {s.cost}★</button>
                )}
              </div>
            )
          })}

          <p className="shop-section-title">PALETTES</p>
          {!resolved.canMixPalettes && (
            <p className="dp-fx-desc" style={{ margin: '0 0 0.25rem' }}>
              Switch to Classic or Blueprint to mix unlocked palettes.
            </p>
          )}
          {LOCKED_PALETTE_IDS.map(id => {
            const p = PALETTES[id]
            const tone = p[resolved.effectiveMode]
            const freeViaSynth = resolved.activeSkinId === 'synthwave' && id === 'synthwave'
            const owned = unlockedPalettes.includes(id)
            const active = resolved.effectivePalette === id
            return (
              <div key={id} className="shop-row">
                <span
                  className="shop-swatch"
                  style={{ background: `linear-gradient(135deg, ${tone.c1} 50%, ${tone.c2} 50%)` }}
                  aria-hidden="true"
                />
                <span style={{ fontFamily: 'var(--pixel)', fontSize: '0.69rem', flex: 1 }}>{p.label}</span>
                {active ? (
                  <span className="shop-owned">{freeViaSynth && !owned ? '✓ INCLUDED' : '✓ ACTIVE'}</span>
                ) : owned ? (
                  resolved.canMixPalettes
                    ? <button type="button" className="dp-btn" onClick={() => setPalette(id)}>USE</button>
                    : <span className="shop-owned">✓ OWNED</span>
                ) : freeViaSynth ? (
                  <span className="shop-owned">✓ INCLUDED</span>
                ) : (
                  <button
                    type="button"
                    className="shop-buy-btn"
                    disabled={coins < p.cost}
                    onClick={() => buyPalette(id)}
                  >BUY {p.cost}★</button>
                )}
              </div>
            )
          })}

          <p className="shop-section-title">WALKER COMPANIONS</p>
          {COMPANIONS.map(comp => {
            const owned = comp.cost === 0 || ownedCompanions.includes(comp.id)
            const active = activeCompanion === comp.id
            return (
              <div key={comp.id} className="shop-row">
                <span style={{ fontFamily: 'var(--pixel)', fontSize: '0.69rem', flex: 1 }}>
                  {comp.label}
                </span>
                {active ? (
                  <span className="shop-owned">✓ ACTIVE</span>
                ) : owned ? (
                  <button type="button" className="dp-btn" onClick={() => handleCompanion(comp)}>EQUIP</button>
                ) : (
                  <button
                    type="button"
                    className="shop-buy-btn"
                    disabled={coins < comp.cost}
                    onClick={() => handleCompanion(comp)}
                  >BUY {comp.cost}★</button>
                )}
              </div>
            )
          })}

          <p className="shop-section-title">UPGRADES</p>
          {UPGRADES.map(u => {
            const owned = ownedUpgrades.includes(u.id)
            return (
              <div key={u.id} className="shop-row">
                <span style={{ fontFamily: 'var(--body)', fontSize: '0.82rem', fontWeight: 600, flex: 1 }}>
                  {u.label} — {u.desc}
                </span>
                {owned
                  ? <span className="shop-owned">✓ OWNED</span>
                  : <button
                      type="button"
                      className="shop-buy-btn"
                      disabled={coins < u.cost}
                      onClick={() => buyUpgrade(u)}
                    >BUY {u.cost}★</button>
                }
              </div>
            )
          })}
        </div>

        <div className="w98-dialog-footer">
          <button type="button" className="w98-btn-ok" data-modal-initial onClick={onClose}>CLOSE</button>
        </div>
      </div>
    </div>
  )
}
