// Derived from the single source of truth in src/theme/registry.js
import { PALETTES, MIXABLE_PALETTE_IDS } from '../theme/registry.js'

export const PALETTE_COLORS_LIGHT = Object.fromEntries(
  MIXABLE_PALETTE_IDS.map(id => [id, [PALETTES[id].light.c1, PALETTES[id].light.c2]])
)

export const PALETTE_COLORS_DARK = Object.fromEntries(
  MIXABLE_PALETTE_IDS.map(id => [id, [PALETTES[id].dark.c1, PALETTES[id].dark.c2]])
)
