import { useRef, useState } from 'react'
import { useModalA11y } from '../hooks/useModalA11y'
import { ACHIEVEMENT_CATALOG } from '../utils/achievements'
import { getCoins, getUnlockedSkins, getUnlockedPalettes } from '../utils/coins'
import { storageGetJSON, storageSet, storageSetJSON } from '../utils/storage'
import { exportSaveCode, importSaveCode } from '../utils/dailySeed'
import { playClick, playSuccess, playBlip } from '../utils/sound'

export default function CartridgeShelf({ onClose }) {
  const modalRef = useRef(null)
  useModalA11y(modalRef, onClose)

  const [seen, setSeen] = useState(() => storageGetJSON('seen-achievements', [], Array.isArray))
  const [saveInput, setSaveInput] = useState('')
  const [status, setStatus] = useState('')

  const seenSet = new Set(seen)
  const unlockedCount = ACHIEVEMENT_CATALOG.filter(a => seenSet.has(a.id)).length
  const pct = Math.round((unlockedCount / ACHIEVEMENT_CATALOG.length) * 100)

  const handleExport = () => {
    const code = exportSaveCode({
      coins: getCoins(),
      unlockedSkins: getUnlockedSkins(),
      unlockedPalettes: getUnlockedPalettes(),
      seenAchievements: seen,
    })
    setSaveInput(code)
    try { navigator.clipboard?.writeText(code) } catch { /* ignore */ }
    playSuccess()
    setStatus('✓ Save code generated & copied to clipboard!')
  }

  const handleImport = () => {
    const res = importSaveCode(saveInput)
    if (!res.ok) {
      playBlip(220)
      setStatus(`✕ ${res.error}`)
      return
    }
    const { coins, unlockedSkins, unlockedPalettes, seenAchievements } = res.data
    storageSet('portfolio-coins', coins)
    storageSetJSON('unlocked-skins', unlockedSkins)
    storageSetJSON('unlocked-palettes', unlockedPalettes)
    storageSetJSON('seen-achievements', seenAchievements)
    setSeen(seenAchievements)
    window.dispatchEvent(new CustomEvent('coins-update', { detail: coins }))
    window.dispatchEvent(new CustomEvent('skin-unlocked', { detail: unlockedSkins }))
    window.dispatchEvent(new CustomEvent('palette-unlocked', { detail: unlockedPalettes }))
    playSuccess()
    setStatus(`✓ Restored ${coins}★, ${unlockedSkins.length} skins, ${seenAchievements.length} cartridges!`)
  }

  return (
    <div className="w98-dialog-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
      <div
        ref={modalRef}
        className="w98-dialog shelf-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="shelf-title"
        tabIndex={-1}
      >
        <div className="w98-dialog-titlebar">
          <span className="w98-dialog-icon" aria-hidden="true">🎮</span>
          <span id="shelf-title" className="w98-dialog-title">Cartridge Shelf &amp; Save Code</span>
          <button type="button" className="w98-ctrl w98-close-sm" onClick={onClose} aria-label="Close Cartridge Shelf">✕</button>
        </div>

        <div className="w98-dialog-body shelf-body">
          <div className="shelf-progress-row">
            <span className="demo-label">CARTRIDGES COLLECTED: {unlockedCount}/{ACHIEVEMENT_CATALOG.length} ({pct}%)</span>
            <div className="shelf-bar-track" aria-hidden="true">
              <div className="shelf-bar-fill" style={{ width: `${pct}%` }} />
            </div>
          </div>

          <div className="shelf-grid">
            {ACHIEVEMENT_CATALOG.map(ach => {
              const owned = seenSet.has(ach.id)
              const [title, desc] = ach.label.split(' — ')
              return (
                <div key={ach.id} className={`cartridge-card${owned ? ' owned' : ' locked'}`}>
                  <div className="cartridge-grip" aria-hidden="true" />
                  <div className="cartridge-title">{owned ? '★ ' : '▢ '}{title}</div>
                  <div className="cartridge-desc">{owned ? desc : 'Locked — keep exploring'}</div>
                </div>
              )
            })}
          </div>

          <div className="shelf-save-box">
            <label htmlFor="save-code-input" className="demo-label">CROSS-DEVICE SAVE CODE (AM1 + CRC16)</label>
            <input
              id="save-code-input"
              type="text"
              className="shelf-save-input"
              value={saveInput}
              onChange={e => setSaveInput(e.target.value)}
              placeholder="Click EXPORT or paste AM1.... code here"
              spellCheck={false}
            />
            <div className="dp-custom-actions">
              <button type="button" className="dp-btn" onClick={handleExport}>EXPORT SAVE</button>
              <button type="button" className="shop-buy-btn" disabled={!saveInput.trim()} onClick={handleImport}>IMPORT SAVE</button>
              <button type="button" className="dp-btn" onClick={() => { playClick(); setSaveInput(''); setStatus('') }}>CLEAR</button>
            </div>
            {status && <p className="shelf-status" role="status">{status}</p>}
          </div>
        </div>

        <div className="w98-dialog-footer">
          <button type="button" className="w98-btn-ok" data-modal-initial onClick={onClose}>CLOSE</button>
        </div>
      </div>
    </div>
  )
}
