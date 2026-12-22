// Production bundle-size budget gate — ensures zero unexpected bloat in main or lazy chunks.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'

const STATIC_DIR = path.resolve(process.cwd(), 'dist', 'static')
assert.ok(fs.existsSync(STATIC_DIR), 'dist/static/ missing — run npm run build first')

const BUDGETS = {
  mainJsGz: 112 * 1024,   // 112 KB gzip ceiling for main entry bundle
  mainCssGz: 26 * 1024,   // 26 KB gzip ceiling for main stylesheet
  lazyChunkGz: 14 * 1024, // 14 KB gzip ceiling per lazy route/modal chunk
}

const files = fs.readdirSync(STATIC_DIR)
let mainJs = 0
let mainCss = 0
let checked = 0

for (const f of files) {
  const full = path.join(STATIC_DIR, f)
  if (!fs.statSync(full).isFile()) continue
  const gz = zlib.gzipSync(fs.readFileSync(full)).length
  checked++
  if (/^index-.*\.js$/.test(f)) {
    mainJs = gz
    assert.ok(gz <= BUDGETS.mainJsGz, `Main JS ${f} (${(gz / 1024).toFixed(2)} KB gz) exceeds ${(BUDGETS.mainJsGz / 1024)} KB budget`)
  } else if (/^index-.*\.css$/.test(f)) {
    mainCss = gz
    assert.ok(gz <= BUDGETS.mainCssGz, `Main CSS ${f} (${(gz / 1024).toFixed(2)} KB gz) exceeds ${(BUDGETS.mainCssGz / 1024)} KB budget`)
  } else if (f.endsWith('.js') || f.endsWith('.css')) {
    assert.ok(gz <= BUDGETS.lazyChunkGz, `Lazy chunk ${f} (${(gz / 1024).toFixed(2)} KB gz) exceeds ${(BUDGETS.lazyChunkGz / 1024)} KB budget`)
  }
}

assert.ok(mainJs > 0 && mainCss > 0, 'Main JS/CSS chunks not found in dist/static/')
console.log(`verify:budget PASS — ${checked} chunks checked (main JS ${(mainJs / 1024).toFixed(2)} KB gz, main CSS ${(mainCss / 1024).toFixed(2)} KB gz)`)
