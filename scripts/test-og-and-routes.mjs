import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { SHARE_META } from '../functions/p/[slug].js'

const ROOT = process.cwd()

// 1. Validate Cloudflare _routes.json scopes functions strictly to /p/*
const routes = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', '_routes.json'), 'utf8'))
assert.equal(routes.version, 1)
assert.deepEqual(routes.include, ['/p/*'])
assert.ok(routes.exclude.includes('/static/*'))

// 2. Validate every SHARE_META entry has a pre-rendered PNG in public/og/<slug>.png
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47])
for (const [slug, meta] of Object.entries(SHARE_META)) {
  assert.ok(meta.title && meta.desc && meta.image.endsWith(`/og/${slug}.png`))
  const pngPath = path.join(ROOT, 'public', 'og', `${slug}.png`)
  assert.ok(fs.existsSync(pngPath), `Missing pre-rendered OG image: public/og/${slug}.png`)
  const buf = fs.readFileSync(pngPath)
  assert.ok(buf.length > 5000, `OG image too small: ${slug}.png`)
  assert.ok(buf.subarray(0, 4).equals(PNG_MAGIC), `Invalid PNG magic bytes in ${slug}.png`)
}

console.log('test-og-and-routes: ALL PASS')
