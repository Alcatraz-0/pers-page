import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');

function testManifest() {
  const manifestPath = path.join(PUBLIC_DIR, 'manifest.webmanifest');
  assert.ok(fs.existsSync(manifestPath), 'public/manifest.webmanifest must exist');

  const raw = fs.readFileSync(manifestPath, 'utf8');
  const manifest = JSON.parse(raw);

  assert.equal(manifest.name, 'Anand Meena — Software Engineer Portfolio');
  assert.equal(manifest.short_name, 'Anand Meena');
  assert.equal(manifest.start_url, '/');
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.background_color, '#1a1612');
  assert.equal(manifest.theme_color, '#0f766e');
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length > 0, 'manifest must declare at least one icon');

  for (const icon of manifest.icons) {
    assert.ok(typeof icon.src === 'string' && icon.src.startsWith('/'), `icon.src must start with "/": ${icon.src}`);
    const assetPath = path.join(PUBLIC_DIR, icon.src.replace(/^\/+/, ''));
    assert.ok(fs.existsSync(assetPath), `manifest icon asset must exist on disk: ${assetPath}`);
  }

  console.log('[PASS] manifest.webmanifest');
}

function testServiceWorker() {
  const swPath = path.join(PUBLIC_DIR, 'sw.js');
  assert.ok(fs.existsSync(swPath), 'public/sw.js must exist');

  const source = fs.readFileSync(swPath, 'utf8');

  // Syntax check without executing
  assert.doesNotThrow(() => new Function(source), 'public/sw.js must have valid JS syntax');

  assert.match(source, /CACHE_NAME\s*=\s*['"]anand-portfolio-v1['"]/, 'SW must define CACHE_NAME = anand-portfolio-v1');
  assert.match(source, /request\.method\s*!==\s*['"]GET['"]/, 'SW must guard against non-GET requests');
  assert.match(source, /url\.origin\s*!==\s*self\.location\.origin/, 'SW must guard against cross-origin requests');
  assert.match(source, /\/static\//, 'SW must handle /static/ with Cache-First');
  assert.match(source, /cacheFirst/, 'SW must implement cacheFirst strategy');
  assert.match(source, /\/resume\.pdf/, 'SW must handle /resume.pdf');
  assert.match(source, /networkFirst/, 'SW must implement networkFirst strategy');
  assert.match(source, /\/theme-init\.js/, 'SW must handle /theme-init.js');
  assert.match(source, /response\.ok/, 'SW must not cache non-ok responses');
  assert.match(source, /anand-portfolio-/, 'SW activate handler must prune older anand-portfolio-* caches');
  assert.match(source, /self\.clients\.claim\(\)/, 'SW activate handler must call self.clients.claim()');

  console.log('[PASS] sw.js');
}

function testResumeBuilder() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'anand-resume-test-'));
  const outPdf = path.join(tmpDir, 'resume-ssot.pdf');

  try {
    const scriptPath = path.join(ROOT_DIR, 'scripts', 'build-resume.mjs');
    assert.ok(fs.existsSync(scriptPath), 'scripts/build-resume.mjs must exist');

    const stdout = execFileSync(process.execPath, [scriptPath, `--out=${outPdf}`], {
      cwd: ROOT_DIR,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    assert.ok(fs.existsSync(outPdf), 'Generated resume PDF must exist');
    const buf = fs.readFileSync(outPdf);
    assert.equal(buf.subarray(0, 5).toString('ascii'), '%PDF-', 'Generated file must start with %PDF-');
    assert.ok(buf.length > 10 * 1024, `Generated PDF must be > 10 KB (got ${buf.length})`);

    console.log(`[PASS] build-resume.mjs (${buf.length} bytes)`);
    if (stdout.trim()) console.log(`       ${stdout.trim()}`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

testManifest();
testServiceWorker();
testResumeBuilder();
console.log('[PASS] All PWA and resume generator checks passed.');
