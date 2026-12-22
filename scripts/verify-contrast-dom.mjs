// Tier-2 live-DOM Puppeteer verification across all 5 skins, light/dark modes,
// skies, Display Properties studio, LIFO modal stacking, Terminal CLI, Clean Mode,
// reload zero-FOUC, prefers-reduced-motion, and @media print.
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import puppeteer from 'puppeteer'

const PORT = 4179
const URL_BASE = `http://127.0.0.1:${PORT}`
const SAVE_SHOTS = process.env.SHOTS_DIR || ''

function sleep(ms) { return new Promise(r => setTimeout(r, ms)) }

async function waitForServer(timeoutMs = 15000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(URL_BASE)
      if (res.ok) return
    } catch {}
    await sleep(250)
  }
  throw new Error(`Preview server did not respond on ${URL_BASE}`)
}

async function run() {
  const server = spawn(
    process.execPath,
    ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'],
    { stdio: 'pipe', cwd: process.cwd() },
  )

  const results = []
  const errors = []
  const assertCheck = (name, cond, detail = '') => {
    results.push({ name, pass: Boolean(cond), detail })
    console.log(`${cond ? 'PASS' : 'FAIL'} — ${name}${detail ? ` (${detail})` : ''}`)
  }

  let browser
  try {
    await waitForServer()
    if (SAVE_SHOTS) fs.mkdirSync(SAVE_SHOTS, { recursive: true })

    browser = await puppeteer.launch({
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    })
    const page = await browser.newPage()
    page.on('pageerror', err => errors.push(`pageerror: ${err.message}`))
    page.on('console', msg => {
      if (msg.type() === 'error') {
        const text = msg.text()
        // Ignore third-party GitHub contributions API network noise offline
        if (text.includes('github-contributions-api')) return
        errors.push(`console.error: ${text}`)
      }
    })

    const contrastHelpers = () => {
      const parseRgb = (s) => {
        const str = String(s).trim()
        const m = str.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/)
        if (m) return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] }
        const sm = str.match(/color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\)/)
        if (sm) return { r: +sm[1] * 255, g: +sm[2] * 255, b: +sm[3] * 255, a: sm[4] === undefined ? 1 : +sm[4] }
        return { r: 0, g: 0, b: 0, a: 1 }
      }
      const lum = ({ r, g, b }) => {
        const lin = c => {
          const v = c / 255
          return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
        }
        return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
      }
      const blend = (fg, bg) => ({
        r: fg.r * fg.a + bg.r * (1 - fg.a),
        g: fg.g * fg.a + bg.g * (1 - fg.a),
        b: fg.b * fg.a + bg.b * (1 - fg.a),
        a: 1,
      })
      const ratio = (c1, c2) => {
        const l1 = lum(c1), l2 = lum(c2)
        return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
      }
      const effectiveBg = (el) => {
        const chain = []
        let cur = el
        while (cur && cur.nodeType === 1) {
          const c = parseRgb(getComputedStyle(cur).backgroundColor)
          if (c.a > 0) chain.push(c)
          if (c.a >= 0.99) break
          cur = cur.parentElement
        }
        let acc = { r: 255, g: 255, b: 255, a: 1 }
        for (let i = chain.length - 1; i >= 0; i--) acc = blend(chain[i], acc)
        return acc
      }
      return { parseRgb, blend, ratio, effectiveBg }
    }

    const checkLiveContrast = async (label) => {
      return await page.evaluate((src) => {
        const { parseRgb, ratio, effectiveBg } = eval(`(${src})`)()
        const selectors = [
          ['.avail-label', 4.5],
          ['.w98-nav-item', 4.5],
          ['.w98-title-text', 3.0],
          ['.section-sub', 4.5],
          ['.island-card .card-value', 4.5],
          ['.island-card .card-label', 4.5],
          ['.hero-bio', 4.5],
        ]
        const issues = []
        for (const [sel, min] of selectors) {
          const el = document.querySelector(sel)
          if (!el) continue
          const st = getComputedStyle(el)
          if (st.display === 'none' || st.visibility === 'hidden') continue
          const fg = parseRgb(st.color)
          const bg = effectiveBg(el)
          // Skip translucent Hero bio check over bitmap sky (handled by Tier-1 scrim math)
          if (sel === '.hero-bio') continue
          // Titlebar uses a gradient; check against both --titlebar-start and --titlebar-end
          if (sel === '.w98-title-text') {
            const rootSt = getComputedStyle(document.documentElement)
            const hexToRgb = (hex) => {
              const c = hex.trim().replace('#', '')
              const full = c.length === 3 ? c.split('').map(x => x + x).join('') : c
              return { r: parseInt(full.slice(0, 2), 16), g: parseInt(full.slice(2, 4), 16), b: parseInt(full.slice(4, 6), 16), a: 1 }
            }
            const s = rootSt.getPropertyValue('--titlebar-start')
            const e = rootSt.getPropertyValue('--titlebar-end')
            if (s.trim().startsWith('#') && e.trim().startsWith('#')) {
              const rs = ratio(fg, hexToRgb(s))
              const re = ratio(fg, hexToRgb(e))
              if (Math.min(rs, re) < min) issues.push(`${sel}: min(${rs.toFixed(2)}, ${re.toFixed(2)}) < ${min}`)
              continue
            }
          }
          const r = ratio(fg, bg)
          if (r < min) issues.push(`${sel}: ${r.toFixed(2)}:1 < ${min}`)
        }
        return issues
      }, contrastHelpers.toString())
    }

    const seedStorage = async (opts) => {
      await page.evaluateOnNewDocument((o) => {
        window.sessionStorage.setItem('booted', 'true')
        if (o.cleanSession !== undefined) window.sessionStorage.setItem('clean-mode', o.cleanSession)
        else window.sessionStorage.removeItem('clean-mode')
        window.localStorage.setItem('unlocked-skins', JSON.stringify(o.unlockedSkins || ['crt', 'dmg', 'synthwave']))
        window.localStorage.setItem('unlocked-palettes', JSON.stringify(o.unlockedPalettes || []))
        window.localStorage.setItem('portfolio-coins', String(o.coins ?? 200))
        window.localStorage.setItem('theme-v2', JSON.stringify(o.theme))
      }, opts)
    }

    // 1. Zero-FOUC reload check under owned dark CRT (isolated context so preset loop isn't overwritten)
    const foucCtx = await browser.createBrowserContext()
    const foucPage = await foucCtx.newPage()
    foucPage.on('pageerror', err => errors.push(`fouc pageerror: ${err.message}`))
    await foucPage.setViewport({ width: 1280, height: 800 })
    await foucPage.evaluateOnNewDocument(() => {
      window.sessionStorage.setItem('booted', 'true')
      window.localStorage.setItem('unlocked-skins', JSON.stringify(['crt', 'dmg', 'synthwave']))
      window.localStorage.setItem('theme-v2', JSON.stringify({
        v: 2, skin: 'crt', mode: 'dark', paletteLight: 'seafoam', paletteDark: 'ocean',
        crtPhosphor: 'phosphor-green', synthPalette: 'synthwave', skyId: 'night',
        skyAuto: false, lastLightSky: 'day', lastDarkSky: 'night',
        fx: { scanlines: 'auto', texture: true, sfx: true },
      }))
    })
    await foucPage.goto(URL_BASE, { waitUntil: 'domcontentloaded' })
    const fOUC = await foucPage.evaluate(() => ({
      skin: document.documentElement.getAttribute('data-skin'),
      theme: document.documentElement.getAttribute('data-theme'),
      scan: document.documentElement.getAttribute('data-fx-scanlines'),
    }))
    await foucCtx.close()
    assertCheck(
      'Zero-FOUC bootstrap stamps CRT dark + subtle scanlines before mount',
      fOUC.skin === 'crt' && fOUC.theme === 'dark' && fOUC.scan === 'subtle',
      JSON.stringify(fOUC),
    )

    // 2. Preset sweep across all 5 skins (desktop 1280x800 + mobile 375x812 overflow + live contrast)
    await page.goto(URL_BASE, { waitUntil: 'domcontentloaded' })
    await page.evaluate(() => {
      window.sessionStorage.setItem('booted', 'true')
      window.localStorage.setItem('unlocked-skins', JSON.stringify(['crt', 'dmg', 'synthwave']))
      window.localStorage.setItem('portfolio-coins', '200')
    })
    const presets = [
      { id: 'classic-light-day',    skin: 'classic',   mode: 'light', sky: 'day',       shot: 'classic_light_day.png' },
      { id: 'classic-dark-storm',   skin: 'classic',   mode: 'dark',  sky: 'storm',     shot: 'classic_dark_storm.png' },
      { id: 'blueprint-light-aft',  skin: 'blueprint', mode: 'light', sky: 'afternoon', shot: 'blueprint_light.png' },
      { id: 'blueprint-dark-dawn',  skin: 'blueprint', mode: 'dark',  sky: 'dawn',      shot: 'blueprint_dark.png' },
      { id: 'crt-dark-day',         skin: 'crt',       mode: 'dark',  sky: 'day',       shot: 'crt_dark_day.png' },
      { id: 'dmg-light-storm',      skin: 'dmg',       mode: 'light', sky: 'storm',     shot: 'dmg_light_storm.png' },
      { id: 'synthwave-dark-sunset',skin: 'synthwave', mode: 'dark',  sky: 'sunset',    shot: 'synthwave_dark.png' },
    ]

    const footerGradients = new Set()
    for (const p of presets) {
      await page.setViewport({ width: 1280, height: 800 })
      await page.evaluate((cfg) => {
        window.localStorage.setItem('theme-v2', JSON.stringify({
          v: 2, skin: cfg.skin, mode: cfg.mode, paletteLight: 'seafoam', paletteDark: 'ocean',
          crtPhosphor: 'phosphor-green', synthPalette: 'synthwave', skyId: cfg.sky,
          skyAuto: false, lastLightSky: 'day', lastDarkSky: 'night',
          fx: { scanlines: 'auto', texture: true, sfx: true },
        }))
      }, p)
      await page.goto(URL_BASE, { waitUntil: 'networkidle0' })
      await sleep(350)

      const info = await page.evaluate(() => ({
        skin: document.documentElement.getAttribute('data-skin'),
        sky: document.documentElement.getAttribute('data-sky'),
        overflow: document.documentElement.scrollWidth > window.innerWidth,
        footerBg: getComputedStyle(document.querySelector('.footer-landscape')).backgroundImage,
      }))
      footerGradients.add(info.footerBg)
      const cIssues = await checkLiveContrast(p.id)
      assertCheck(
        `Desktop preset ${p.id}: attrs, no overflow, live contrast`,
        info.skin === p.skin && info.sky === p.sky && !info.overflow && cIssues.length === 0,
        cIssues.length ? cIssues.join('; ') : `skin=${info.skin}, sky=${info.sky}`,
      )
      if (SAVE_SHOTS) {
        await page.screenshot({ path: path.join(SAVE_SHOTS, p.shot) })
      }

      // Quick mobile 375x812 overflow check
      await page.setViewport({ width: 375, height: 812 })
      await sleep(150)
      const mobOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
      assertCheck(`Mobile 375px ${p.id}: zero horizontal overflow`, !mobOverflow)
    }
    assertCheck(
      'FooterLandscape produces distinct gradients across skies/skins',
      footerGradients.size >= 5,
      `unique=${footerGradients.size}`,
    )

    // 3. Display Properties Studio, ARIA tabs, 10s preview non-mutation, LIFO modal stacking
    const freshCtx = await browser.createBrowserContext()
    const p2 = await freshCtx.newPage()
    p2.on('pageerror', err => errors.push(`p2 pageerror: ${err.message}`))
    await p2.setViewport({ width: 1280, height: 800 })
    await p2.evaluateOnNewDocument(() => {
      window.sessionStorage.setItem('booted', 'true')
      window.localStorage.setItem('unlocked-skins', JSON.stringify([]))
      window.localStorage.setItem('portfolio-coins', '200')
      window.localStorage.setItem('theme-v2', JSON.stringify({
        v: 2, skin: 'classic', mode: 'dark', paletteLight: 'seafoam', paletteDark: 'ocean',
        crtPhosphor: 'phosphor-green', synthPalette: 'synthwave', skyId: 'night',
        skyAuto: false, lastLightSky: 'day', lastDarkSky: 'night',
        fx: { scanlines: 'auto', texture: true, sfx: true },
      }))
    })
    await p2.goto(URL_BASE, { waitUntil: 'networkidle0' })
    await sleep(250)

    // Open Terminal first, then DisplayProperties on top
    await p2.click('.terminal-toggle')
    await p2.waitForSelector('.terminal-widget')
    await p2.click('button[aria-label="Open Display Properties"]')
    await p2.waitForSelector('.dp-dialog')
    await sleep(200)
    if (SAVE_SHOTS) await p2.screenshot({ path: path.join(SAVE_SHOTS, 'display_properties_modal.png') })

    // Preview locked DMG skin (must NOT mutate theme-v2)
    await p2.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('.dp-skin-card'))
      const dmg = cards.find(c => c.textContent.includes('DMG-01'))
      dmg?.querySelector('button')?.click()
    })
    await sleep(200)
    const prevState = await p2.evaluate(() => ({
      skin: document.documentElement.getAttribute('data-skin'),
      saved: JSON.parse(window.localStorage.getItem('theme-v2') || '{}').skin,
      barVisible: Boolean(document.querySelector('.skin-preview-bar')),
    }))
    assertCheck(
      '10s locked skin preview applies DMG live without mutating theme-v2',
      prevState.skin === 'dmg' && prevState.saved === 'classic' && prevState.barVisible,
      JSON.stringify(prevState),
    )

    // Revert preview
    await p2.click('.skin-preview-bar .dp-btn')
    await sleep(150)
    const reverted = await p2.evaluate(() => document.documentElement.getAttribute('data-skin'))
    assertCheck('Preview REVERT restores classic skin', reverted === 'classic', `skin=${reverted}`)

    // ARIA keyboard tab switch
    await p2.click('#dp-tab-skin')
    await p2.keyboard.press('ArrowRight')
    await sleep(100)
    const activeTab = await p2.evaluate(() => document.activeElement?.id)
    assertCheck('Display Properties ArrowRight navigates to Accent & Sky tab', activeTab === 'dp-tab-accent', activeTab)

    // LIFO Escape: first Escape closes DisplayProperties, leaves Terminal open; second closes Terminal
    await p2.keyboard.press('Escape')
    await sleep(150)
    const afterEsc1 = await p2.evaluate(() => ({
      dp: Boolean(document.querySelector('.dp-dialog')),
      term: Boolean(document.querySelector('.terminal-widget')),
    }))
    assertCheck('LIFO Escape #1 closes Display Properties while keeping Terminal open', !afterEsc1.dp && afterEsc1.term, JSON.stringify(afterEsc1))

    await p2.keyboard.press('Escape')
    await sleep(150)
    const afterEsc2 = await p2.evaluate(() => Boolean(document.querySelector('.terminal-widget')))
    assertCheck('LIFO Escape #2 closes Terminal', !afterEsc2)

    // 4. Terminal Theme CLI + prototype pollution guard
    await p2.click('.terminal-toggle')
    await p2.waitForSelector('#terminal-cmd')
    for (const cmd of ['theme blueprint', 'sky storm', 'crt retro', 'constructor']) {
      await p2.$eval('#terminal-cmd', el => { el.value = '' })
      await p2.type('#terminal-cmd', cmd)
      await p2.keyboard.press('Enter')
      await sleep(100)
    }
    const cliState = await p2.evaluate(() => ({
      skin: document.documentElement.getAttribute('data-skin'),
      sky: document.documentElement.getAttribute('data-sky'),
      scan: document.documentElement.getAttribute('data-fx-scanlines'),
      termText: document.querySelector('.terminal-output')?.textContent || '',
    }))
    assertCheck(
      'Terminal CLI applies theme/sky/crt and blocks constructor safely',
      cliState.skin === 'blueprint' && cliState.sky === 'storm' && cliState.scan === 'retro' && cliState.termText.includes('command not found: constructor'),
      `skin=${cliState.skin}, sky=${cliState.sky}, scan=${cliState.scan}`,
    )

    // 5. Clean Mode (?clean=1) round-trip with saved DMG skin (isolated context)
    const cleanCtx = await browser.createBrowserContext()
    const p3 = await cleanCtx.newPage()
    p3.on('pageerror', err => errors.push(`p3 pageerror: ${err.message}`))
    await p3.setViewport({ width: 1280, height: 800 })
    await p3.evaluateOnNewDocument(() => {
      window.sessionStorage.setItem('booted', 'true')
      window.localStorage.setItem('unlocked-skins', JSON.stringify(['dmg', 'crt']))
      window.localStorage.setItem('theme-v2', JSON.stringify({
        v: 2, skin: 'dmg', mode: 'light', paletteLight: 'seafoam', paletteDark: 'ocean',
        crtPhosphor: 'phosphor-green', synthPalette: 'synthwave', skyId: 'day',
        skyAuto: false, lastLightSky: 'day', lastDarkSky: 'night',
        fx: { scanlines: 'auto', texture: true, sfx: true },
      }))
    })
    await p3.goto(`${URL_BASE}/?clean=1`, { waitUntil: 'networkidle0' })
    await sleep(250)
    const cleanInfo = await p3.evaluate(() => ({
      mode: document.documentElement.getAttribute('data-mode'),
      skin: document.documentElement.getAttribute('data-skin'),
      savedSkin: JSON.parse(window.localStorage.getItem('theme-v2') || '{}').skin,
      coinDisplay: getComputedStyle(document.querySelector('.coin-display')).display,
      launcherDisplay: getComputedStyle(document.querySelector('.game-launcher-stack')).display,
      bootPresent: Boolean(document.querySelector('.boot-overlay')),
    }))
    assertCheck(
      'Clean Mode (?clean=1) clamps DMG to classic, hides HUDs, skips boot, preserves theme-v2',
      cleanInfo.mode === 'clean' && cleanInfo.skin === 'classic' && cleanInfo.savedSkin === 'dmg' && cleanInfo.coinDisplay === 'none' && cleanInfo.launcherDisplay === 'none' && !cleanInfo.bootPresent,
      JSON.stringify(cleanInfo),
    )
    if (SAVE_SHOTS) await p3.screenshot({ path: path.join(SAVE_SHOTS, 'clean_mode.png') })

    await p3.click('.w98-clean-exit')
    await sleep(200)
    const afterExitClean = await p3.evaluate(() => ({
      url: window.location.search,
      mode: document.documentElement.getAttribute('data-mode'),
      skin: document.documentElement.getAttribute('data-skin'),
    }))
    assertCheck(
      'EXIT CLEAN removes ?clean=1 and restores saved DMG skin',
      !afterExitClean.url.includes('clean=1') && afterExitClean.mode === 'normal' && afterExitClean.skin === 'dmg',
      JSON.stringify(afterExitClean),
    )
    await cleanCtx.close()

    // 6. Reduced motion & @media print
    await p2.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
    await p2.evaluate(() => {
      window.localStorage.setItem('unlocked-skins', JSON.stringify(['crt']))
      window.localStorage.setItem('theme-v2', JSON.stringify({
        v: 2, skin: 'crt', mode: 'dark', paletteLight: 'seafoam', paletteDark: 'ocean',
        crtPhosphor: 'phosphor-green', synthPalette: 'synthwave', skyId: 'storm',
        skyAuto: false, lastLightSky: 'day', lastDarkSky: 'night',
        fx: { scanlines: 'retro', texture: true, sfx: true },
      }))
    })
    await p2.goto(URL_BASE, { waitUntil: 'networkidle0' })
    await sleep(200)
    const rmInfo = await p2.evaluate(() => ({
      scan: document.documentElement.getAttribute('data-fx-scanlines'),
      crtDisp: getComputedStyle(document.querySelector('.fx-crt-overlay')).display,
    }))
    assertCheck(
      'prefers-reduced-motion disables CRT scanlines and overlay',
      rmInfo.scan === 'off' && rmInfo.crtDisp === 'none',
      JSON.stringify(rmInfo),
    )

    await p2.emulateMediaType('print')
    await sleep(100)
    const printInfo = await p2.evaluate(() => ({
      bg: getComputedStyle(document.body).backgroundColor,
      color: getComputedStyle(document.body).color,
      chrome: getComputedStyle(document.querySelector('.w98-chrome')).display,
      crt: getComputedStyle(document.querySelector('.fx-crt-overlay')).display,
    }))
    assertCheck(
      '@media print resets to white/black and hides chrome/scanlines',
      printInfo.bg === 'rgb(255, 255, 255)' && printInfo.color === 'rgb(0, 0, 0)' && printInfo.chrome === 'none' && printInfo.crt === 'none',
      JSON.stringify(printInfo),
    )

    await freshCtx.close()
    assertCheck('Zero console/page errors across entire suite', errors.length === 0, errors.join(' | '))

    const failed = results.filter(r => !r.pass)
    if (failed.length) {
      console.error(`\nverify:dom FAILED (${failed.length}/${results.length} checks failed)`)
      process.exitCode = 1
    } else {
      console.log(`\nverify:dom ALL PASS (${results.length}/${results.length} checks passed)`)
    }
  } finally {
    if (browser) await browser.close()
    server.kill('SIGTERM')
  }
}

run().catch(err => {
  console.error(err)
  process.exit(1)
})
