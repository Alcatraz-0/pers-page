import assert from 'node:assert/strict'
import fs from 'node:fs'

const css = fs.readFileSync('src/index.css', 'utf8')
// 1. Legacy inline palette/theme declarations moved to tokens.css
assert.ok(!css.includes('[data-palette="hacker"]'), 'palette vars must live in tokens.css only')
// 2. No #1a1a2e dark chrome clash or hardcoded #c0c0c0 dialog backgrounds
assert.ok(!css.includes('#1a1a2e'), 'remove clashing #1a1a2e dark chrome')
assert.ok(!css.includes('background: #c0c0c0'), 'chrome/dialogs must consume --chrome-bg / --dialog-bg')
// 3. No !important color overrides in #hero[data-sky]
const heroBlock = css.match(/#hero\[data-sky[\s\S]{0,1200}/)?.[0] || ''
assert.ok(!heroBlock.includes('!important'), 'hero sky readability must use tokens without !important')
// 4. Required new contracts present
assert.ok(css.includes('.arcade-surface'), 'missing .arcade-surface contract')
assert.ok(css.includes('.fx-crt-overlay'), 'missing .fx-crt-overlay rule')
assert.ok(css.includes('[data-mode="clean"]'), 'missing Clean Mode CSS rules')
assert.ok(css.includes('--dialog-bg') && css.includes('--chrome-bg'), 'dialogs & chrome must consume semantic tokens')
assert.ok(css.includes('--scene-filter'), 'scene layers must consume --scene-filter')
assert.ok(css.includes('--focus-ring-chrome'), 'chrome focus ring must consume --focus-ring-chrome')
// 5. Never apply CSS filter directly to html or body (breaks position: fixed)
assert.ok(!/(?:^|\n)\s*(?:html|body)[^{]*\{[^}]*\bfilter\s*:/m.test(css), 'never apply filter to html/body')

console.log('test-css-contracts: ALL PASS')
