// Pure interactive terminal command dispatcher (safe Object.hasOwn lookup, zero DOM globals)
import { PROJECTS, RESEARCH, SKILL_GROUPS, CONTACT_ITEMS } from '../data/index.js'
import {
  SKINS, SKIN_IDS, FREE_SKIN_IDS, LOCKED_SKIN_IDS,
  PALETTES, MIXABLE_PALETTE_IDS, FREE_PALETTE_IDS, LOCKED_PALETTE_IDS,
  SKY_IDS, UPGRADES,
} from '../theme/registry.js'

const TIPS = [
  'Try the Konami code (↑↑↓↓←→←→BA) for 50 free coins!',
  'Click the cat in the footer for 5 coins.',
  'The RPG shop lets you spend coins on permanent upgrades.',
  'Open 🎨 Display Properties to preview & unlock World Skins.',
  'Try "theme blueprint", "sky storm", or "crt subtle" right here.',
  'Scroll to 100% XP in the bottom bar to see the HIRE ME prompt.',
  'Press ESC to close any game or dialog.',
  "Try 'help' to see all commands.",
]

const ACHIEVEMENTS = [
  { id: 'projects',        label: 'CODE ARCHAEOLOGIST — Unearthed 8 projects' },
  { id: 'skills',          label: 'SKILL TREE MAXED — Full stack detected' },
  { id: 'research',        label: 'SCHOLAR DETECTED — Research papers found' },
  { id: 'resume',          label: 'LORE UNLOCKED — Full timeline explored' },
  { id: 'contact',         label: 'FINAL BOSS REACHED — You made it to the end!' },
  { id: 'penny-collector', label: 'PENNY COLLECTOR — 25 coins earned' },
  { id: 'coin-hoarder',    label: 'COIN HOARDER — 100 coins stashed' },
  { id: 'coin-king',       label: "COIN KING — 300 coins — you're filthy rich" },
  { id: 'snake-charmer',   label: 'SNAKE CHARMER — Score > 5 in Snake' },
  { id: 'grid-master',     label: 'GRID MASTER — Reached the 2048 tile!' },
  { id: 'bug-slayer',      label: 'BUG SLAYER — 10 bugs squashed total!' },
]

function skillBar(pct) {
  const filled = Math.round(pct / 10)
  return '█'.repeat(filled) + '░'.repeat(10 - filled)
}

function ownedSkin(id, themeApi) {
  return FREE_SKIN_IDS.includes(id) || (themeApi?.unlockedSkins || []).includes(id)
}

function ownedPalette(id, themeApi) {
  return FREE_PALETTE_IDS.includes(id) || (themeApi?.unlockedPalettes || []).includes(id)
}

const COMMANDS = {
  help: () => [
    { text: 'AVAILABLE COMMANDS:', cls: 'c2' },
    { text: '  about        who is Anand?' },
    { text: '  skills       tech stack breakdown' },
    { text: '  projects     what has been built' },
    { text: '  research     published & ongoing work' },
    { text: '  contact      how to reach me' },
    { text: '  theme [id]   list/switch OS world skins (or reset)' },
    { text: '  palette [id] list/switch accent palettes' },
    { text: '  sky [id]     set sky (night..storm | auto)' },
    { text: '  crt [mode]   scanlines (auto | off | subtle | retro | on)' },
    { text: '  clean [m]    recruiter clean mode (on | off)' },
    { text: '  coins        check your coin balance' },
    { text: '  shop         browse skins, palettes & upgrades' },
    { text: '  scores       view game high scores' },
    { text: '  achievements see unlocked achievements' },
    { text: '  tip          get a random tip' },
    { text: '  clear        clear the terminal' },
    { text: '  exit         close this window' },
    { text: '  ...          there may be other commands', cls: 'muted' },
  ],
  about: () => [
    { text: 'ANAND MEENA', cls: 'c1' },
    { text: 'Software Engineer · MS CS @ UIC (GPA 4.0 / 4.0)' },
    { text: 'Ex-Founding SWE @ Oplexa · Ex-SAMPL Lab' },
    { text: 'San Francisco, CA · Cloud · ML · Distributed Systems' },
  ],
  skills: () => {
    const top = SKILL_GROUPS.flatMap(g => g.items)
      .sort((a, b) => b.pct - a.pct)
      .slice(0, 6)
    return [
      { text: 'TOP SKILLS:', cls: 'c2' },
      ...top.map(s => ({
        text: `  [${skillBar(s.pct)}] ${s.name.padEnd(28)} ${s.pct}%`,
        cls: 'ok',
      })),
    ]
  },
  projects: () => [
    { text: `PROJECTS (${PROJECTS.length}):`, cls: 'c2' },
    ...PROJECTS.map(p => ({ text: `  [${p.id}]  ${p.name}` })),
  ],
  research: () => [
    { text: 'RESEARCH:', cls: 'c2' },
    ...RESEARCH.flatMap(r => [
      { text: `  [${r.status === 'published' ? 'PUBLISHED' : 'IN PREP'}]  ${r.title}`, cls: r.status === 'published' ? 'ok' : '' },
      { text: `             ${r.statusLabel}`, cls: 'muted' },
    ]),
  ],
  contact: () => [
    { text: 'CONTACT:', cls: 'c2' },
    ...CONTACT_ITEMS.map(c => ({ text: `  ${c.icon.padEnd(4)} ${c.value}` })),
  ],
  whoami: () => [
    { text: 'Checking identity...', cls: 'muted' },
    { text: 'PLAYER ONE', cls: 'c1' },
    { text: 'Clearance: FULL ACCESS', cls: 'ok' },
    { text: 'Status: READY TO HIRE', cls: 'c2' },
  ],
  sudo: () => [{ text: 'Nice try. You cannot sudo rm -rf me.', cls: 'err' }],
  coffee: () => [
    { text: 'Brewing...', cls: 'muted' },
    { text: '  ( (  ', cls: 'c2' },
    { text: "   ) ) ", cls: 'c2' },
    { text: ' .____. ', cls: 'c2' },
    { text: ' |    | ', cls: 'c2' },
    { text: " '----' ", cls: 'c2' },
    { text: 'Coffee ready. +5 focus. -3 sleep.', cls: 'ok' },
  ],
  hack: () => [
    { text: 'Initializing hack sequence...', cls: 'muted' },
    { text: 'Bypassing firewall........... DONE', cls: 'ok' },
    { text: 'Accessing mainframe............. ACCESS DENIED', cls: 'err' },
    { text: "Just kidding. I don't do that.", cls: 'c1' },
    { text: 'Try: skills, projects, research, theme crt', cls: 'muted' },
  ],
  matrix: (_args, themeApi) => {
    const out = [
      { text: '01001000 01100101 01101100 01101100 01101111', cls: 'c2' },
      { text: '01010111 01101111 01110010 01101100 01100100', cls: 'c2' },
      { text: 'Decoding...', cls: 'muted' },
      { text: '"Hello World" — still the most powerful program.', cls: 'ok' },
    ]
    if (themeApi) {
      if (ownedSkin('crt', themeApi)) {
        themeApi.setSkin('crt')
        out.push({ text: '> Switched to CRT PHOSPHOR mode.', cls: 'ok' })
      } else {
        themeApi.startPreview('crt')
        out.push({ text: `> Previewing CRT PHOSPHOR (10s) — unlock for ${SKINS.crt.cost}★ in ☆ SHOP or 🎨 Display.`, cls: 'c1' })
      }
    }
    return out
  },
  theme: (args, themeApi) => {
    const target = args[0]
    if (!target) {
      return [
        { text: `WORLD SKINS (active: ${themeApi.resolved.activeSkinId}):`, cls: 'c2' },
        ...SKIN_IDS.map(id => {
          const s = SKINS[id]
          const tag = ownedSkin(id, themeApi) ? (id === themeApi.resolved.activeSkinId ? 'ACTIVE' : 'OWNED') : `${s.cost}★`
          return { text: `  ${id.padEnd(11)} [${tag}]  ${s.modes.join('/')}` }
        }),
        { text: 'Usage: theme <id|reset>', cls: 'muted' },
      ]
    }
    if (target === 'reset') {
      themeApi.resetClassic()
      return [{ text: 'Reset to Win98 Classic default.', cls: 'ok' }]
    }
    if (!Object.hasOwn(SKINS, target)) {
      return [{ text: `Unknown skin: ${target}. Try: ${SKIN_IDS.join(', ')}`, cls: 'err' }]
    }
    if (ownedSkin(target, themeApi)) {
      themeApi.setSkin(target)
      return [{ text: `Switched skin to ${SKINS[target].label}.`, cls: 'ok' }]
    }
    themeApi.startPreview(target)
    return [
      { text: `Previewing ${SKINS[target].label} for 10s...`, cls: 'c1' },
      { text: `Unlock permanently for ${SKINS[target].cost}★ in ☆ SHOP or 🎨 Display Properties.`, cls: 'muted' },
    ]
  },
  palette: (args, themeApi) => {
    const skinId = themeApi.resolved.activeSkinId
    const skin = SKINS[skinId]
    const target = args[0]
    if (!target) {
      const list = skin.palettePolicy === 'mixable'
        ? MIXABLE_PALETTE_IDS
        : (skin.palettePolicy === 'curated' ? skin.allowedPalettes : [skin.defaultPalette])
      return [
        { text: `PALETTES for ${skin.shortLabel} (active: ${themeApi.resolved.effectivePalette}):`, cls: 'c2' },
        ...list.map(id => {
          const p = PALETTES[id]
          const tag = id === themeApi.resolved.effectivePalette
            ? 'ACTIVE'
            : (skinId === 'synthwave' && (id === 'synthwave' || id === 'cyberpunk')) || skinId === 'crt' || skinId === 'dmg' || ownedPalette(id, themeApi)
              ? 'OWNED'
              : `${p.cost}★`
          return { text: `  ${id.padEnd(15)} [${tag}]` }
        }),
        { text: 'Usage: palette <id>', cls: 'muted' },
      ]
    }
    if (skin.palettePolicy === 'locked') {
      return [{ text: `${skin.label} locks its authentic 4-tone palette. Try "theme classic".`, cls: 'err' }]
    }
    if (!Object.hasOwn(PALETTES, target)) {
      return [{ text: `Unknown palette: ${target}.`, cls: 'err' }]
    }
    if (skin.palettePolicy === 'curated') {
      if (!skin.allowedPalettes.includes(target)) {
        return [{ text: `${target} is not available on ${skin.shortLabel}. Allowed: ${skin.allowedPalettes.join(', ')}`, cls: 'err' }]
      }
      if (skinId === 'synthwave' && target !== 'synthwave' && target !== 'cyberpunk' && !ownedPalette(target, themeApi)) {
        return [{ text: `${target} is locked (${PALETTES[target].cost}★ in ☆ SHOP).`, cls: 'err' }]
      }
      themeApi.setPalette(target)
      return [{ text: `Palette set to ${target}.`, cls: 'ok' }]
    }
    if (!PALETTES[target].mixable) {
      return [{ text: `${target} is skin-specific and not mixable on ${skin.shortLabel}.`, cls: 'err' }]
    }
    if (!ownedPalette(target, themeApi)) {
      return [{ text: `${target} is locked (${PALETTES[target].cost}★ in ☆ SHOP).`, cls: 'err' }]
    }
    themeApi.setPalette(target)
    return [{ text: `Palette set to ${target}.`, cls: 'ok' }]
  },
  sky: (args, themeApi) => {
    const target = args[0]
    if (!target) {
      return [
        { text: `SKY: ${themeApi.resolved.skyId} (auto: ${themeApi.persisted.skyAuto ? 'on' : 'off'})`, cls: 'c2' },
        { text: `  Options: ${SKY_IDS.join(' | ')} | auto`, cls: 'muted' },
      ]
    }
    if (target === 'auto') {
      themeApi.setSkyAuto(true)
      return [{ text: 'Sky synced to local clock (auto: on).', cls: 'ok' }]
    }
    if (!SKY_IDS.includes(target)) {
      return [{ text: `Unknown sky: ${target}. Options: ${SKY_IDS.join(', ')}, auto`, cls: 'err' }]
    }
    themeApi.setSky(target)
    return [{ text: `Sky set to ${target.toUpperCase()}.`, cls: 'ok' }]
  },
  crt: (args, themeApi) => {
    const target = args[0]
    if (!target) {
      return [
        { text: `SCANLINES: pref=${themeApi.persisted.fx.scanlines} (effective: ${themeApi.resolved.effectiveScanlines})`, cls: 'c2' },
        { text: '  Options: auto | off | subtle | retro | on', cls: 'muted' },
      ]
    }
    const mapped = target === 'on' ? 'subtle' : target
    if (!['auto', 'off', 'subtle', 'retro'].includes(mapped)) {
      return [{ text: `Invalid crt mode: ${target}. Use auto|off|subtle|retro|on`, cls: 'err' }]
    }
    themeApi.setScanlines(mapped)
    return [{ text: `Scanlines set to ${mapped.toUpperCase()}.`, cls: 'ok' }]
  },
  clean: (args, themeApi) => {
    const target = args[0]
    if (!target) {
      return [
        { text: `CLEAN MODE: ${themeApi.cleanMode ? 'ON' : 'OFF'}`, cls: 'c2' },
        { text: '  Usage: clean on | off', cls: 'muted' },
      ]
    }
    if (target === 'on') {
      themeApi.setCleanMode(true)
      return [{ text: 'Recruiter Clean Mode enabled.', cls: 'ok' }]
    }
    if (target === 'off') {
      themeApi.setCleanMode(false)
      return [{ text: 'Recruiter Clean Mode disabled.', cls: 'ok' }]
    }
    return [{ text: `Invalid option: ${target}. Use on|off`, cls: 'err' }]
  },
  ls: () => [{ text: 'projects/  skills/  research/  contact/' }],
  pwd: () => [{ text: '/home/anand/portfolio', cls: 'ok' }],
  date: () => [{ text: new Date().toDateString().toUpperCase(), cls: 'c1' }],
  clear: () => '__CLEAR__',
  exit:  () => '__EXIT__',
  close: () => '__EXIT__',
  coins: (_args, _themeApi, envApi) => {
    const bal = envApi.getCoins()
    return [
      { text: `★ BALANCE: ${bal} COINS`, cls: 'c1' },
      { text: 'Earn more: Snake, Quiz, RPG, 2048, Breakout, Invaders, Code Typer, Bugs...' },
      { text: 'Spend: open ☆ SHOP, 🎨 Display Properties, or ⚔ RPG', cls: 'muted' },
    ]
  },
  shop: () => [
    { text: 'WORLD SKINS:', cls: 'c2' },
    ...LOCKED_SKIN_IDS.map(id => {
      const s = SKINS[id]
      return { text: `  ${id.padEnd(11)} — ${s.cost} ★  (${s.label})` }
    }),
    { text: 'PALETTES:', cls: 'c2' },
    ...LOCKED_PALETTE_IDS.map(id => {
      const p = PALETTES[id]
      return { text: `  ${id.padEnd(11)} — ${p.cost} ★` }
    }),
    { text: 'UPGRADES:', cls: 'c2' },
    ...UPGRADES.map(u => ({ text: `  ${u.label.padEnd(15)} — ${u.cost} ★` })),
    { text: '> Click ☆ SHOP (bottom-right) or 🎨 Display Properties to unlock', cls: 'muted' },
  ],
  scores: (_args, _themeApi, envApi) => {
    const fmt = (key, suffix) => {
      const val = envApi.getScore(key)
      return val !== null && val !== undefined ? `${val} ${suffix}` : '---'
    }
    return [
      { text: 'HIGH SCORES', cls: 'c2' },
      { text: `  Snake:       ${fmt('snake-best', 'pts')}` },
      { text: `  2048:        ${fmt('game2048-best', 'tile')}` },
      { text: `  Breakout:    ${fmt('breakout-best', 'pts')}` },
      { text: `  Invaders:    ${fmt('invaders-best', 'pts')}` },
      { text: `  Quiz:        ${fmt('quiz-best', '/8 correct')}` },
      { text: `  RPG:         ${fmt('rpg-best', 'coins earned')}` },
      { text: `  Code Typer:  ${fmt('ctyper-best', 'wpm')}` },
      { text: `  Whack-a-Bug: ${fmt('wab-best', 'bugs')}` },
    ]
  },
  achievements: (_args, _themeApi, envApi) => {
    const seen = new Set(envApi.getSeenAchievements())
    return [
      { text: 'ACHIEVEMENTS', cls: 'c2' },
      ...ACHIEVEMENTS.map(({ id, label }) => {
        const unlocked = seen.has(id)
        return { text: `  [${unlocked ? '✓' : '✗'}] ${label}`, cls: unlocked ? 'ok' : 'muted' }
      }),
    ]
  },
  tip: () => [
    { text: 'TIP:', cls: 'c2' },
    { text: `  ${TIPS[Math.floor(Math.random() * TIPS.length)]}` },
  ],
}

export function executeTerminalCommand(rawCmd, themeApi, envApi) {
  const trimmed = String(rawCmd || '').trim().toLowerCase()
  if (!trimmed) return []
  const parts = trimmed.split(/\s+/)
  const key = parts[0]
  const args = parts.slice(1)
  const fn = Object.hasOwn(COMMANDS, trimmed)
    ? COMMANDS[trimmed]
    : Object.hasOwn(COMMANDS, key)
      ? COMMANDS[key]
      : null
  if (!fn) {
    return [{ text: `command not found: ${trimmed}. try "help"`, cls: 'err' }]
  }
  return fn(args, themeApi, envApi)
}
