import { useEffect, useState } from 'react'
import { useTheme } from '../theme/ThemeContext'
import { SKINS } from '../theme/registry'
import { getCoins } from '../utils/coins'
import { playBlip, playClick, playUnlockChime } from '../utils/sound'

export default function SkinPreviewBar() {
  const { preview, cancelPreview, purchaseSkin } = useTheme()
  const [coins, setCoins] = useState(getCoins)

  useEffect(() => {
    const sync = (e) => setCoins(typeof e.detail === 'number' ? e.detail : getCoins())
    window.addEventListener('coins-update', sync)
    return () => window.removeEventListener('coins-update', sync)
  }, [])

  if (!preview) return null
  const spec = SKINS[preview.skin]
  if (!spec) return null

  const handleUnlock = () => {
    const res = purchaseSkin(preview.skin)
    if (res.ok) {
      setCoins(res.balance)
      playUnlockChime()
    } else {
      setCoins(getCoins())
      playBlip(200)
    }
  }

  return (
    <div className="skin-preview-bar" role="status" aria-live="polite">
      <span className="skin-preview-label">
        PREVIEWING {spec.shortLabel} · {preview.remainingSec}s
      </span>
      <div className="skin-preview-actions">
        <button
          type="button"
          className="shop-buy-btn"
          disabled={coins < spec.cost}
          onClick={handleUnlock}
        >
          UNLOCK {spec.cost}★
        </button>
        <button
          type="button"
          className="dp-btn"
          onClick={() => { playClick(); cancelPreview() }}
        >
          REVERT
        </button>
      </div>
    </div>
  )
}
