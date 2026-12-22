import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { PROJECTS, STATS, RESEARCH } from '../src/data/index.js'

const ROOT = process.cwd()
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')

const html = read('index.html')
const hero = read('src/components/Hero.jsx')
const boot = read('src/components/BootSequence.jsx')
const pstats = read('src/components/PlayerStats.jsx')

// 1. Project count stays synced across STATS and BootSequence
const projStat = STATS.find(s => /PROJECTS/i.test(s.label))
assert.equal(Number(projStat?.value), PROJECTS.length, 'STATS project count drifted from PROJECTS.length')
assert.ok(boot.includes(`${PROJECTS.length}`), 'BootSequence project count drifted from PROJECTS.length')

// 2. Banned/inaccurate claims never regress into live files
for (const [name, content] of [['index.html', html], ['Hero.jsx', hero], ['BootSequence.jsx', boot], ['PlayerStats.jsx', pstats]]) {
  assert.ok(!/Summa Cum Laude/i.test(content), `Banned phrase "Summa Cum Laude" regressed in ${name}`)
}

// 3. SAMPL Lab confirmed 0.916 / 0.904 metrics remain present in RESEARCH
assert.ok(RESEARCH.some(r => r.abstract.includes('0.916') && r.abstract.includes('0.904')), 'SAMPL Lab 0.916/0.904 metrics missing from RESEARCH')

// 4. index.html contains valid JSON-LD @graph
const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)
assert.ok(ldMatch, 'Missing JSON-LD script in index.html')
const ld = JSON.parse(ldMatch[1])
assert.ok(Array.isArray(ld['@graph']) && ld['@graph'].length >= 3, 'JSON-LD must include rich @graph entries')

console.log('check-data-sync: ALL PASS')
