// Read-only Virtual Filesystem (VFS) derived directly from src/data/index.js
// Pure ESM — zero DOM globals so Node tests and Terminal share one implementation.
import { PROJECTS, RESEARCH, SKILL_GROUPS, EXPERIENCE, EDUCATION, CONTACT_ITEMS } from '../data/index.js'

export const VFS_HOME = '/home/anand'

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 28)
}

function buildTreeData() {
  const projectEntries = {}
  for (const p of PROJECTS) {
    const fname = `${p.id}_${slugify(p.name)}.md`
    projectEntries[fname] = {
      type: 'file',
      href: p.github || '#projects',
      content: [
        `# FILE_${p.id} — ${p.name}`,
        `Category: ${p.badge}`,
        '',
        p.desc,
        '',
        `Stack: ${p.tech.join(', ')}`,
        p.github ? `GitHub: ${p.github}` : 'GitHub: private / proprietary',
      ].join('\n'),
    }
  }

  const researchEntries = {}
  for (const r of RESEARCH) {
    const fname = `${slugify(r.title)}.md`
    const primary = r.actions.find(a => a.href)
    researchEntries[fname] = {
      type: 'file',
      href: primary?.href || '#research',
      content: [
        `# ${r.title}`,
        `Status: ${r.statusLabel}`,
        `Venue: ${r.venue}`,
        '',
        r.abstract,
        ...(primary ? ['', `Link: ${primary.href}`] : []),
      ].join('\n'),
    }
  }

  const skillEntries = {}
  for (const g of SKILL_GROUPS) {
    const fname = `${slugify(g.label)}.txt`
    skillEntries[fname] = {
      type: 'file',
      href: '#skills',
      content: [
        `[${g.label}]`,
        ...g.items.map(i => `  ${i.name.padEnd(30)} ${i.pct}%`),
      ].join('\n'),
    }
  }

  return {
    type: 'dir',
    children: {
      home: {
        type: 'dir',
        children: {
          anand: {
            type: 'dir',
            children: {
              'about.txt': {
                type: 'file',
                href: '#hero',
                content: [
                  'ANAND MEENA — Software Engineer (ML Systems & Cloud Infrastructure)',
                  'MS Computer Science @ UIC (GPA 4.0 / 4.0) · San Francisco, CA',
                  'Ex-Founding Software Engineer @ Oplexa · Ex-SAMPL Lab (FPGA/Quantum ML)',
                ].join('\n'),
              },
              'resume.txt': {
                type: 'file',
                href: '/resume.pdf',
                content: [
                  '=== EXPERIENCE ===',
                  ...EXPERIENCE.map(e => `• [${e.date}] ${e.role} @ ${e.org}`),
                  '',
                  '=== EDUCATION ===',
                  ...EDUCATION.map(e => `• [${e.date}] ${e.role} @ ${e.org}`),
                  '',
                  'PDF: /resume.pdf (run "open resume.txt" to view)',
                ].join('\n'),
              },
              'contact.txt': {
                type: 'file',
                href: '#contact',
                content: CONTACT_ITEMS.map(c => `${c.label.padEnd(10)} ${c.value}`).join('\n'),
              },
              '.secret': {
                type: 'file',
                hidden: true,
                content: [
                  'You found the hidden dotfile!',
                  'Try the Konami code (↑↑↓↓←→←→BA) for +50★, press "?" for shortcuts,',
                  'or try "?role=ml-systems", "?role=cloud-infra", "?role=fullstack", and "?clean=1".',
                ].join('\n'),
              },
              projects: { type: 'dir', children: projectEntries },
              research: { type: 'dir', children: researchEntries },
              skills:   { type: 'dir', children: skillEntries },
            },
          },
        },
      },
    },
  }
}

const ROOT = buildTreeData()

export function resolvePath(cwd = VFS_HOME, input = '') {
  const raw = String(input || '').trim()
  let base
  if (!raw) base = cwd || VFS_HOME
  else if (raw === '~') base = VFS_HOME
  else if (raw.startsWith('~/')) base = `${VFS_HOME}/${raw.slice(2)}`
  else if (raw.startsWith('/')) base = raw
  else base = `${cwd || VFS_HOME}/${raw}`

  const stack = []
  for (const seg of base.split('/')) {
    if (!seg || seg === '.') continue
    if (seg === '..') {
      if (stack.length > 0) stack.pop()
    } else {
      stack.push(seg)
    }
  }
  return '/' + stack.join('/')
}

export function getNode(absPath) {
  if (absPath === '/') return ROOT
  const segs = absPath.split('/').filter(Boolean)
  let cur = ROOT
  for (const s of segs) {
    if (!cur || cur.type !== 'dir' || !Object.hasOwn(cur.children, s)) return null
    cur = cur.children[s]
  }
  return cur
}

export function listDir(cwd, target = '', opts = {}) {
  const abs = resolvePath(cwd, target)
  const node = getNode(abs)
  if (!node) return { ok: false, error: `ls: cannot access '${target || abs}': No such file or directory` }
  if (node.type === 'file') {
    const name = abs.split('/').pop()
    return { ok: true, path: abs, entries: [{ name, type: 'file' }] }
  }
  const entries = Object.keys(node.children)
    .filter(k => opts.all || (!k.startsWith('.') && !node.children[k].hidden))
    .sort()
    .map(name => ({ name, type: node.children[name].type }))
  return { ok: true, path: abs, entries }
}

export function readFile(cwd, target) {
  if (!target) return { ok: false, error: 'cat: missing file operand' }
  const abs = resolvePath(cwd, target)
  const node = getNode(abs)
  if (!node) return { ok: false, error: `cat: ${target}: No such file or directory` }
  if (node.type === 'dir') return { ok: false, error: `cat: ${target}: Is a directory` }
  return { ok: true, path: abs, content: node.content, href: node.href || null }
}

export function buildTree(cwd = VFS_HOME, target = '', maxDepth = 3) {
  const abs = resolvePath(cwd, target)
  const start = getNode(abs)
  if (!start) return { ok: false, error: `tree: ${target}: No such file or directory` }
  const out = [abs === VFS_HOME ? '~' : abs]
  function walk(node, prefix, depth) {
    if (node.type !== 'dir' || depth >= maxDepth) return
    const keys = Object.keys(node.children)
      .filter(k => !k.startsWith('.') && !node.children[k].hidden)
      .sort()
    keys.forEach((k, idx) => {
      const last = idx === keys.length - 1
      const child = node.children[k]
      out.push(`${prefix}${last ? '└── ' : '├── '}${k}${child.type === 'dir' ? '/' : ''}`)
      if (child.type === 'dir') walk(child, prefix + (last ? '    ' : '│   '), depth + 1)
    })
  }
  walk(start, '', 0)
  return { ok: true, lines: out }
}

export function completePath(cwd = VFS_HOME, partial = '') {
  const raw = String(partial || '')
  const slashIdx = raw.lastIndexOf('/')
  const dirPart = slashIdx === -1 ? '' : raw.slice(0, slashIdx + 1)
  const namePart = slashIdx === -1 ? raw : raw.slice(slashIdx + 1)
  const searchDir = dirPart ? resolvePath(cwd, dirPart) : cwd
  const node = getNode(searchDir)
  if (!node || node.type !== 'dir') return []
  const showHidden = namePart.startsWith('.')
  return Object.keys(node.children)
    .filter(k => (showHidden || !k.startsWith('.')) && k.startsWith(namePart))
    .sort()
    .map(k => `${dirPart}${k}${node.children[k].type === 'dir' ? '/' : ''}`)
}

export function formatPromptPath(cwd = VFS_HOME) {
  if (cwd === VFS_HOME) return '~'
  if (cwd.startsWith(`${VFS_HOME}/`)) return `~/${cwd.slice(VFS_HOME.length + 1)}`
  return cwd || '~'
}
