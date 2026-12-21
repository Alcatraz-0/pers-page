import { useRef, useState } from 'react'
import { useModalA11y } from '../hooks/useModalA11y'
import { getCoins, addCoins, getUnlockedPalettes } from '../utils/coins'
import { playSuccess } from '../utils/sound'
import { storageGet, storageSet, storageSetJSON } from '../utils/storage'

const LOCKED_PALETTES = [
  { id: 'synthwave', label: 'SYNTHWAVE', c1: '#be185d' },
  { id: 'aurora',    label: 'AURORA',    c1: '#6d28d9' },
  { id: 'ember',     label: 'EMBER',     c1: '#c2410c' },
  { id: 'neon',      label: 'NEON',      c1: '#c2410c' },
  { id: 'teal',      label: 'TEAL',      c1: '#0f766e' },
]

const UPGRADES = [
  { id: 'cursor-rainbow', label: 'RAINBOW CURSOR', cost: 100, desc: '2× sparkle effects' },
  { id: 'guestbook-vip',  label: 'VIP BADGE',      cost: 25,  desc: '★VIP on guestbook posts' },
]

export default function CoinShop({ onClose }) {
  const modalRef = useRef(null)
  useModalA11y(modalRef, onClose)

  const [coins, setCoins] = useState(getCoins)
  const [ownedPalettes, setOwnedPalettes] = useState(getUnlockedPalettes)
  const [ownedUpgrades, setOwnedUpgrades] = useState(() =>
    UPGRADES.filter(u => storageGet(u.id) === '1').map(u => u.id)
  )

  const buyPalette = (id) => {
    if (coins < 50 || ownedPalettes.includes(id)) return
    const next = addCoins(-50)
    setCoins(next)
    const updated = [...ownedPalettes, id]
    storageSetJSON('unlocked-palettes', updated)
    setOwnedPalettes(updated)
    window.dispatchEvent(new Event('palette-unlocked'))
    playSuccess()
  }

  const buyUpgrade = (upgrade) => {
    if (coins < upgrade.cost || ownedUpgrades.includes(upgrade.id)) return
    const next = addCoins(-upgrade.cost)
    setCoins(next)
    storageSet(upgrade.id, '1')
    setOwnedUpgrades(prev => [...prev, upgrade.id])
    window.dispatchEvent(new CustomEvent('upgrade-unlocked', { detail: upgrade.id }))
    playSuccess()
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

          <p className="shop-section-title">PALETTES</p>
          {LOCKED_PALETTES.map(p => {
            const owned = ownedPalettes.includes(p.id)
            const canAfford = coins >= 50
            return (
              <div key={p.id} className="shop-row">
                <span className="shop-swatch" style={{ background: p.c1 }} aria-hidden="true" />
                <span style={{ fontFamily: 'var(--pixel)', fontSize: '0.69rem', flex: 1 }}>{p.label}</span>
                {owned
                  ? <span className="shop-owned">✓ OWNED</span>
                  : <button
                      type="button"
                      className="shop-buy-btn"
                      disabled={!canAfford}
                      onClick={() => buyPalette(p.id)}
                    >BUY 50★</button>
                }
              </div>
            )
          })}

          <p className="shop-section-title">UPGRADES</p>
          {UPGRADES.map(u => {
            const owned = ownedUpgrades.includes(u.id)
            const canAfford = coins >= u.cost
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
                      disabled={!canAfford}
                      onClick={() => buyUpgrade(u)}
                    >BUY {u.cost}★</button>
                }
              </div>
            )
          })}
        </div>

        <div className="w98-dialog-footer">
          <button type="button" className="w98-btn-ok" onClick={onClose}>CLOSE</button>
        </div>
      </div>
    </div>
  )
}
