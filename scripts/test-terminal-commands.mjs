import assert from 'node:assert/strict'
import { executeTerminalCommand } from '../src/components/terminalCommands.js'

function makeEnv(overrides = {}) {
  const calls = []
  const themeApi = {
    resolved: { activeSkinId: 'classic', effectiveMode: 'dark', effectivePalette: 'ocean', skyId: 'night', effectiveScanlines: 'off', canMixPalettes: true },
    persisted: { skyAuto: false, fx: { scanlines: 'auto' } },
    unlockedSkins: [],
    unlockedPalettes: [],
    cleanMode: false,
    setSkin: (id) => { calls.push(['setSkin', id]); return true },
    startPreview: (id) => calls.push(['startPreview', id]),
    resetClassic: () => calls.push(['resetClassic']),
    setPalette: (id) => { calls.push(['setPalette', id]); return true },
    setSky: (id) => calls.push(['setSky', id]),
    setSkyAuto: (v) => calls.push(['setSkyAuto', v]),
    setScanlines: (v) => calls.push(['setScanlines', v]),
    setCleanMode: (v) => calls.push(['setCleanMode', v]),
    ...overrides,
  }
  return { calls, themeApi, envApi: { getCoins: () => 40, getScore: () => null, getSeenAchievements: () => [] } }
}

// 1. Prototype pollution safety preserved
for (const bad of ['constructor', '__proto__', 'toString', 'valueOf', 'hasOwnProperty']) {
  const { themeApi, envApi } = makeEnv()
  const out = executeTerminalCommand(bad, themeApi, envApi)
  assert.ok(Array.isArray(out) && out[0].cls === 'err', `${bad} must return command not found`)
}

// 2. theme <locked> triggers 10s preview without bypassing CoinShop
{
  const { calls, themeApi, envApi } = makeEnv()
  const out = executeTerminalCommand('theme dmg', themeApi, envApi)
  assert.deepEqual(calls, [['startPreview', 'dmg']])
  assert.ok(out.some(l => l.text.includes('75')))
}

// 3. theme blueprint switches immediately (free)
{
  const { calls, themeApi, envApi } = makeEnv()
  executeTerminalCommand('theme blueprint', themeApi, envApi)
  assert.deepEqual(calls, [['setSkin', 'blueprint']])
}

// 4. sky auto & sky storm
{
  const { calls, themeApi, envApi } = makeEnv()
  executeTerminalCommand('sky storm', themeApi, envApi)
  executeTerminalCommand('sky auto', themeApi, envApi)
  assert.deepEqual(calls, [['setSky', 'storm'], ['setSkyAuto', true]])
}

// 5. crt on -> subtle, crt auto -> auto, clean on -> true
{
  const { calls, themeApi, envApi } = makeEnv()
  executeTerminalCommand('crt on', themeApi, envApi)
  executeTerminalCommand('crt auto', themeApi, envApi)
  executeTerminalCommand('clean on', themeApi, envApi)
  assert.deepEqual(calls, [['setScanlines', 'subtle'], ['setScanlines', 'auto'], ['setCleanMode', true]])
}

// 6. matrix triggers 10s CRT preview when locked, or equips CRT when owned
{
  const e1 = makeEnv()
  executeTerminalCommand('matrix', e1.themeApi, e1.envApi)
  assert.deepEqual(e1.calls, [['startPreview', 'crt']])

  const e2 = makeEnv({ unlockedSkins: ['crt'] })
  executeTerminalCommand('matrix', e2.themeApi, e2.envApi)
  assert.deepEqual(e2.calls, [['setSkin', 'crt']])
}

// 7. palette validates locked & skin policy
{
  const eLocked = makeEnv()
  const rLocked = executeTerminalCommand('palette synthwave', eLocked.themeApi, eLocked.envApi)
  assert.equal(rLocked[0].cls, 'err')
  assert.equal(eLocked.calls.length, 0)

  const eFree = makeEnv()
  executeTerminalCommand('palette arcade', eFree.themeApi, eFree.envApi)
  assert.deepEqual(eFree.calls, [['setPalette', 'arcade']])

  const eDmg = makeEnv({
    resolved: { activeSkinId: 'dmg', effectiveMode: 'light', effectivePalette: 'dmg-lcd', skyId: 'day', effectiveScanlines: 'off', canMixPalettes: false },
  })
  const rDmg = executeTerminalCommand('palette arcade', eDmg.themeApi, eDmg.envApi)
  assert.equal(rDmg[0].cls, 'err')
}

// 8. resume & theme/palette list aliases
{
  const { themeApi, envApi } = makeEnv()
  const rRes = executeTerminalCommand('resume', themeApi, envApi)
  assert.ok(rRes.some(l => l.text.includes('/resume.pdf')), 'resume should output PDF path')
  const rThemeList = executeTerminalCommand('theme list', themeApi, envApi)
  assert.ok(rThemeList[0].text.includes('WORLD SKINS'), 'theme list should list skins')
  const rPalList = executeTerminalCommand('palette list', themeApi, envApi)
  assert.ok(rPalList[0].text.includes('PALETTES'), 'palette list should list palettes')
}

// 9. VFS navigation (ls -a, cd, pwd, cat, tree, open)
{
  let cwd = '/home/anand'
  const { themeApi, envApi } = makeEnv()
  const vfsEnv = { ...envApi, getCwd: () => cwd, setCwd: (p) => { cwd = p } }

  const lsA = executeTerminalCommand('ls -a', themeApi, vfsEnv)
  assert.ok(lsA[0].text.includes('.secret'), 'ls -a should list .secret')

  executeTerminalCommand('cd projects', themeApi, vfsEnv)
  assert.equal(cwd, '/home/anand/projects')
  const pwdOut = executeTerminalCommand('pwd', themeApi, vfsEnv)
  assert.equal(pwdOut[0].text, '/home/anand/projects')

  executeTerminalCommand('cd ..', themeApi, vfsEnv)
  assert.equal(cwd, '/home/anand')

  const catOut = executeTerminalCommand('cat about.txt', themeApi, vfsEnv)
  assert.ok(catOut.some(l => l.text.includes('ANAND MEENA')))

  const openRes = executeTerminalCommand('open resume.txt', themeApi, vfsEnv)
  assert.equal(openRes, '__OPEN__:/resume.pdf')

  const treeOut = executeTerminalCommand('tree', themeApi, vfsEnv)
  assert.ok(treeOut.some(l => l.text.includes('projects/')))
}

console.log('test-terminal-commands: ALL PASS')
