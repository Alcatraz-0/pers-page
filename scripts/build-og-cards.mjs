// Pre-renders 1200x630 OpenGraph social cards into public/og/*.png at build time via Puppeteer.
// Zero runtime Cloudflare Worker CPU overhead; crisp pixel-retro styling matching anandmeena.dev.
import fs from 'node:fs'
import path from 'node:path'
import puppeteer from 'puppeteer'

const OUT_DIR = path.resolve(process.cwd(), 'public', 'og')
fs.mkdirSync(OUT_DIR, { recursive: true })

const CARDS = [
  {
    slug: 'oplexa',
    tag: 'FILE_006 · CLOUD INFRA',
    title: 'Multi-Cloud GPU Compute Router & Digital Twin',
    metrics: ['5 Cloud Providers', '30–90s Warm Starts', 'Docker Spot Checkpoints', 'Three.js Twin'],
    accent: '#22d3ee',
    accent2: '#60a5fa',
  },
  {
    slug: 'sec-rag',
    tag: 'FILE_001 · ML & RAG',
    title: 'Multimodal Hybrid RAG for SEC 10-K Analysis',
    metrics: ['85% Table Recall@5', '96% Faithfulness', '150 Filings / 12K Tables', '4.2s Latency'],
    accent: '#4ade80',
    accent2: '#22d3ee',
  },
  {
    slug: 'sampl-qst',
    tag: 'UIC SAMPL LAB · RESEARCH',
    title: 'Neural Quantum State Tomography on DGX + FPGA',
    metrics: ['0.916 (5q) / 0.904 (6q)', '~140 GB Pauli Data', 'Xilinx ZCU216 RFSoC', 'HLS4ML'],
    accent: '#c084fc',
    accent2: '#f472b6',
  },
  {
    slug: 'ml-systems',
    tag: 'RECRUITER LENS · ML / AI',
    title: 'Anand Meena — ML & AI Systems Engineer',
    metrics: ['MS CS @ UIC (4.0 GPA)', 'Springer Published', 'DGX + RFSoC FPGA', 'Hybrid RAG'],
    accent: '#2dd4bf',
    accent2: '#60a5fa',
  },
  {
    slug: 'cloud-infra',
    tag: 'RECRUITER LENS · CLOUD INFRA',
    title: 'Anand Meena — Cloud & Distributed Systems',
    metrics: ['Ex-Founding SWE @ Oplexa', 'Kubernetes + Docker', 'AWS / GCP / Azure', 'Scala + gRPC'],
    accent: '#38bdf8',
    accent2: '#c4b5fd',
  },
  {
    slug: 'fullstack',
    tag: 'RECRUITER LENS · FULL-STACK',
    title: 'Anand Meena — Full-Stack Software Engineer',
    metrics: ['React + Three.js', 'Django + PostgreSQL', 'REST / gRPC APIs', 'San Francisco, CA'],
    accent: '#fb923c',
    accent2: '#fbbf24',
  },
]

function renderHtml(card) {
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1200px; height: 630px; overflow: hidden;
    background: #0c1220;
    background-image: radial-gradient(rgba(255,255,255,0.08) 1px, transparent 0);
    background-size: 24px 24px;
    font-family: ui-monospace, 'Cascadia Mono', 'Courier New', monospace;
    color: #f8fafc;
    display: flex; align-items: center; justify-content: center;
    padding: 44px;
  }
  .win {
    width: 100%; height: 100%;
    background: #131c31;
    border: 3px solid ${card.accent};
    box-shadow: 12px 12px 0 ${card.accent2};
    display: flex; flex-direction: column;
  }
  .bar {
    height: 46px; padding: 0 18px;
    background: linear-gradient(90deg, ${card.accent}, ${card.accent2});
    color: #0b1020; font-weight: 800; font-size: 18px; letter-spacing: 0.06em;
    display: flex; align-items: center; justify-content: space-between;
  }
  .body {
    flex: 1; padding: 44px 48px;
    display: flex; flex-direction: column; justify-content: space-between;
  }
  .tag {
    display: inline-block; align-self: flex-start;
    padding: 8px 16px; border: 2px solid ${card.accent};
    color: ${card.accent}; font-size: 18px; font-weight: 700; letter-spacing: 0.1em;
  }
  h1 {
    font-family: 'Segoe UI', system-ui, sans-serif;
    font-size: 52px; line-height: 1.15; font-weight: 800; color: #ffffff;
    max-width: 980px;
  }
  .metrics { display: flex; flex-wrap: wrap; gap: 14px; }
  .pill {
    padding: 10px 18px; background: #0c1220;
    border: 2px solid rgba(255,255,255,0.22);
    color: #e2e8f0; font-size: 19px; font-weight: 600;
  }
  .foot {
    display: flex; justify-content: space-between; align-items: center;
    border-top: 2px solid rgba(255,255,255,0.14); padding-top: 20px;
    color: #94a3b8; font-size: 18px;
  }
  .url { color: ${card.accent}; font-weight: 700; }
</style></head><body>
  <div class="win">
    <div class="bar">
      <span>Anand_Meena_Portfolio.exe</span>
      <span>[ _ ] [ □ ] [ ✕ ]</span>
    </div>
    <div class="body">
      <div class="tag">${card.tag}</div>
      <h1>${card.title}</h1>
      <div class="metrics">
        ${card.metrics.map(m => `<span class="pill">▸ ${m}</span>`).join('')}
      </div>
      <div class="foot">
        <span>ANAND MEENA · MS CS @ UIC (GPA 4.0 / 4.0) · SAN FRANCISCO, CA</span>
        <span class="url">anandmeena.dev/p/${card.slug}</span>
      </div>
    </div>
  </div>
</body></html>`
}

const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--disable-setuid-sandbox'] })
try {
  const page = await browser.newPage()
  await page.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 })
  for (const card of CARDS) {
    await page.setContent(renderHtml(card), { waitUntil: 'load' })
    const outPath = path.join(OUT_DIR, `${card.slug}.png`)
    await page.screenshot({ path: outPath })
    console.log(`og:build — wrote public/og/${card.slug}.png (${fs.statSync(outPath).size}B)`)
  }
} finally {
  await browser.close()
}
