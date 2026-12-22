// Single Source of Truth (SSOT) for portfolio achievements across AchievementToast & Terminal

export const SECTION_ACHIEVEMENTS = [
  { id: 'projects', sectionId: 'projects', title: 'CODE ARCHAEOLOGIST', desc: 'Unearthed 8 projects' },
  { id: 'skills',   sectionId: 'skills',   title: 'SKILL TREE MAXED',   desc: 'Full stack detected' },
  { id: 'research', sectionId: 'research', title: 'SCHOLAR DETECTED',   desc: 'Research papers found' },
  { id: 'resume',   sectionId: 'resume',   title: 'LORE UNLOCKED',      desc: 'Full timeline explored' },
  { id: 'contact',  sectionId: 'contact',  title: 'FINAL BOSS REACHED', desc: 'You made it to the end!' },
]

export const ACHIEVEMENT_CATALOG = [
  ...SECTION_ACHIEVEMENTS.map(({ id, title, desc }) => ({ id, label: `${title} — ${desc}` })),
  { id: 'penny-collector', label: 'PENNY COLLECTOR — 25 coins earned' },
  { id: 'coin-hoarder',    label: 'COIN HOARDER — 100 coins stashed' },
  { id: 'coin-king',       label: "COIN KING — 300 coins — you're filthy rich" },
  { id: 'snake-charmer',   label: 'SNAKE CHARMER — Score > 5 in Snake' },
  { id: 'grid-master',     label: 'GRID MASTER — Reached the 2048 tile!' },
  { id: 'bug-slayer',      label: 'BUG SLAYER — 10 bugs squashed total!' },
]
