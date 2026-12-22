// Pure ESM metadata for Recruiter Lens (?role=ml-systems | cloud-infra | fullstack)
// Highlights and promotes relevant work without hiding breadth.

export const ROLE_LENSES = [
  {
    id: 'all',
    label: 'ALL WORK',
    shortLabel: 'ALL',
    tagline: 'Full ML, Cloud Infrastructure & Distributed Systems portfolio',
    projectIds: [],
    skillGroups: [],
  },
  {
    id: 'ml-systems',
    label: 'ML & AI SYSTEMS',
    shortLabel: 'ML / AI',
    tagline: 'Multimodal RAG, Neural QST on DGX + FPGA, Fairness & ML Production Pipelines',
    projectIds: ['001', '004', '003', '007', '005'],
    skillGroups: ['ML & AI', 'LANGUAGES'],
  },
  {
    id: 'cloud-infra',
    label: 'CLOUD & INFRA',
    shortLabel: 'CLOUD',
    tagline: 'Multi-Cloud GPU Job Routing, Kubernetes, Docker Spot Checkpoints & Distributed Data',
    projectIds: ['006', '005', '008', '002'],
    skillGroups: ['CLOUD & INFRA', 'BACKEND & DATA'],
  },
  {
    id: 'fullstack',
    label: 'FULL-STACK SWE',
    shortLabel: 'FULL-STACK',
    tagline: 'React + Three.js Digital Twins, Django/PostgreSQL Platforms, REST/gRPC & Cloud Deploys',
    projectIds: ['006', '008', '001', '007'],
    skillGroups: ['BACKEND & DATA', 'LANGUAGES'],
  },
]

export const ROLE_LENS_MAP = Object.fromEntries(ROLE_LENSES.map(r => [r.id, r]))

export function normalizeRoleId(raw) {
  const key = String(raw || '').trim().toLowerCase()
  return Object.hasOwn(ROLE_LENS_MAP, key) ? key : 'all'
}

export function sortProjectsForRole(projects, roleId) {
  const lens = ROLE_LENS_MAP[normalizeRoleId(roleId)]
  if (!lens || lens.projectIds.length === 0) return projects
  const rank = new Map(lens.projectIds.map((id, i) => [id, i]))
  return [...projects].sort((a, b) => {
    const ra = rank.has(a.id) ? rank.get(a.id) : 999
    const rb = rank.has(b.id) ? rank.get(b.id) : 999
    return ra - rb
  })
}

export function isProjectHighlighted(projectId, roleId) {
  const lens = ROLE_LENS_MAP[normalizeRoleId(roleId)]
  return Boolean(lens && lens.projectIds.includes(projectId))
}

export function isSkillGroupHighlighted(groupLabel, roleId) {
  const lens = ROLE_LENS_MAP[normalizeRoleId(roleId)]
  return Boolean(lens && lens.skillGroups.includes(groupLabel))
}
