import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer';
import {
  EXPERIENCE,
  EDUCATION,
  PROJECTS,
  RESEARCH,
  SKILL_GROUPS,
  CONTACT_ITEMS,
} from '../src/data/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function titleCase(str) {
  return String(str ?? '')
    .toLowerCase()
    .replace(/\b([a-z])/g, (m) => m.toUpperCase())
    .replace(/\b(Uic|Ms|Cs|Ml|Ai|Aws|Gcp|Sdk|Api|Sql|Rest|Grpc|Fpga|Dgx|Hls4ml|Llm|Rag|Faiss|Bm25|Nlp|Gpu|Vm|Ide|Cli|Icicbda|Ccis|Acm|Sec|Sf|Gps|Btech|Nsut|Sampl|Rfsoc)\b/g, (m) => m.toUpperCase());
}

function formatSkillGroup(label) {
  return label
    .split(/\s*&\s*/)
    .map((part) => titleCase(part.trim()))
    .join(' & ');
}

function parseOutputPath(argv) {
  const outArg = argv.find((arg) => arg.startsWith('--out='));
  if (outArg) {
    return path.resolve(process.cwd(), outArg.slice('--out='.length));
  }
  if (argv.includes('--write-public')) {
    return path.join(ROOT_DIR, 'public', 'resume.pdf');
  }
  return path.join(ROOT_DIR, 'dist', 'resume-ssot.pdf');
}

function buildResumeHtml() {
  const contactParts = CONTACT_ITEMS.map((item) => {
    const label = escapeHtml(item.value);
    if (item.href) {
      return `<a href="${escapeHtml(item.href)}">${label}</a>`;
    }
    return `<span>${label}</span>`;
  });

  const educationHtml = EDUCATION.map(
    (edu) => `
      <div class="entry">
        <div class="entry-head">
          <span class="entry-org">${escapeHtml(edu.org)}</span>
          <span class="entry-date">${escapeHtml(edu.date)}</span>
        </div>
        <div class="entry-role">${escapeHtml(edu.role)}</div>
        <ul>
          ${edu.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('\n          ')}
        </ul>
      </div>`
  ).join('\n');

  const experienceHtml = EXPERIENCE.map(
    (exp) => `
      <div class="entry">
        <div class="entry-head">
          <span class="entry-org">${escapeHtml(exp.org)}</span>
          <span class="entry-date">${escapeHtml(exp.date)}</span>
        </div>
        <div class="entry-role">${escapeHtml(exp.role)}</div>
        <ul>
          ${exp.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('\n          ')}
        </ul>
      </div>`
  ).join('\n');

  // Keep resume crisp and single-page by selecting the top 4 flagship projects from SSOT
  const selectedProjectIds = new Set(['001', '002', '004', '005']);
  const selectedProjects = PROJECTS.filter((p) => selectedProjectIds.has(p.id));

  const projectsHtml = selectedProjects.map((proj) => {
    const techList = proj.tech.slice(0, 7).join(', ');
    const linkHtml = proj.github
      ? `<a class="proj-link" href="${escapeHtml(proj.github)}">GitHub</a>`
      : '';
    return `
      <div class="entry project-entry">
        <div class="entry-head">
          <span class="entry-org">${escapeHtml(proj.name)}</span>
          <span class="entry-date">${escapeHtml(proj.badge)} ${linkHtml}</span>
        </div>
        <p class="project-desc">${escapeHtml(proj.desc)} <span class="tech-inline"><em>Tech:</em> ${escapeHtml(techList)}</span></p>
      </div>`;
  }).join('\n');

  const researchHtml = RESEARCH.map((r) => {
    const primaryLink = r.actions?.find((a) => a.href);
    const linkHtml = primaryLink
      ? ` · <a class="proj-link" href="${escapeHtml(primaryLink.href)}">${escapeHtml(primaryLink.label)}</a>`
      : '';
    return `
      <div class="entry research-entry">
        <div class="entry-head">
          <span class="entry-org">${escapeHtml(r.title)}</span>
          <span class="entry-date">${escapeHtml(r.statusLabel)}</span>
        </div>
        <div class="entry-role">${escapeHtml(r.venue)}${linkHtml}</div>
      </div>`;
  }).join('\n');

  const skillsHtml = SKILL_GROUPS.map((group) => {
    const names = group.items.map((i) => i.name).join(', ');
    return `<div class="skill-row"><strong>${escapeHtml(formatSkillGroup(group.label))}:</strong> ${escapeHtml(names)}</div>`;
  }).join('\n');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Anand Meena — Resume</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      font-family: "Georgia", "Times New Roman", serif;
      font-size: 7.4pt;
      line-height: 1.18;
      color: #161616;
      background: #ffffff;
    }
    a { color: #0f5f59; text-decoration: none; }
    header {
      text-align: center;
      border-bottom: 1.5px solid #0f766e;
      padding-bottom: 3px;
      margin-bottom: 4px;
    }
    h1 {
      font-size: 14.5pt;
      letter-spacing: 0.06em;
      font-weight: 700;
      color: #111111;
      margin-bottom: 1px;
    }
    .contact {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif;
      font-size: 7pt;
      color: #333333;
      display: flex;
      justify-content: center;
      flex-wrap: wrap;
      gap: 2px 8px;
    }
    section { margin-bottom: 4px; }
    h2 {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif;
      font-size: 7.4pt;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #0f766e;
      border-bottom: 0.75px solid #c9d6d4;
      padding-bottom: 1px;
      margin-bottom: 2.5px;
    }
    .entry { margin-bottom: 2.5px; }
    .entry:last-child { margin-bottom: 0; }
    .entry-head {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 8px;
    }
    .entry-org {
      font-weight: 700;
      font-size: 7.25pt;
      color: #111111;
    }
    .entry-date {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif;
      font-size: 6.45pt;
      color: #444444;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .entry-role {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif;
      font-size: 6.55pt;
      font-style: italic;
      color: #374151;
      margin-bottom: 0.5px;
    }
    ul {
      padding-left: 11px;
      margin-top: 0.5px;
    }
    li {
      margin-bottom: 0.8px;
      font-size: 6.85pt;
      line-height: 1.16;
    }
    .project-desc {
      font-size: 6.8pt;
      line-height: 1.15;
      margin-top: 0.5px;
    }
    .tech-inline { color: #374151; }
    .proj-link {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif;
      font-size: 6.35pt;
      font-weight: 600;
      margin-left: 3px;
    }
    .skills-grid {
      display: flex;
      flex-direction: column;
      gap: 1px;
    }
    .skill-row {
      font-size: 6.8pt;
      line-height: 1.15;
    }
    .skill-row strong {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif;
      font-size: 6.6pt;
      color: #111111;
    }
  </style>
</head>
<body>
  <header>
    <h1>ANAND MEENA</h1>
    <div class="contact">${contactParts.join(' &nbsp;|&nbsp; ')}</div>
  </header>

  <section>
    <h2>Education</h2>
    ${educationHtml}
  </section>

  <section>
    <h2>Experience</h2>
    ${experienceHtml}
  </section>

  <section>
    <h2>Selected Projects</h2>
    ${projectsHtml}
  </section>

  <section>
    <h2>Research &amp; Publications</h2>
    ${researchHtml}
  </section>

  <section>
    <h2>Technical Skills</h2>
    <div class="skills-grid">
      ${skillsHtml}
    </div>
  </section>
</body>
</html>`;
}

function countPdfPages(pdfBuffer) {
  const text = pdfBuffer.toString('latin1');
  const matches = text.match(/\/Type\s*\/Page\b(?!s)/g);
  return matches ? matches.length : 0;
}

async function main() {
  const outputPath = parseOutputPath(process.argv.slice(2));
  const html = buildResumeHtml();

  if (/summa\s+cum\s+laude/i.test(html)) {
    throw new Error('Forbidden claim detected in generated resume HTML: Summa Cum Laude');
  }

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });

  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'domcontentloaded' });
    const pdfData = await page.pdf({
      format: 'Letter',
      printBackground: true,
      margin: {
        top: '0.28in',
        right: '0.35in',
        bottom: '0.28in',
        left: '0.35in',
      },
    });
    const buffer = Buffer.from(pdfData);

    const header = buffer.subarray(0, 5).toString('ascii');
    if (header !== '%PDF-') {
      throw new Error(`Invalid PDF header: expected "%PDF-", got "${header}"`);
    }
    if (buffer.length <= 10 * 1024) {
      throw new Error(`Generated PDF too small: ${buffer.length} bytes (expected > 10240)`);
    }

    fs.writeFileSync(outputPath, buffer);
    const pages = countPdfPages(buffer);
    console.log(`[build-resume] Wrote ${outputPath} (${buffer.length} bytes, ${pages} page${pages === 1 ? '' : 's'})`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error('[build-resume] FAILED:', err);
  process.exit(1);
});
