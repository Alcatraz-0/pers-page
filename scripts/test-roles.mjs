import assert from 'node:assert/strict'
import { PROJECTS, SKILL_GROUPS } from '../src/data/index.js'
import {
  ROLE_LENSES, normalizeRoleId, sortProjectsForRole, isProjectHighlighted, isSkillGroupHighlighted,
} from '../src/data/roles.js'

const validProjIds = new Set(PROJECTS.map(p => p.id))
const validGroups = new Set(SKILL_GROUPS.map(g => g.label))

for (const lens of ROLE_LENSES) {
  for (const id of lens.projectIds) {
    assert.ok(validProjIds.has(id), `Role ${lens.id} references unknown project ${id}`)
  }
  for (const grp of lens.skillGroups) {
    assert.ok(validGroups.has(grp), `Role ${lens.id} references unknown skill group ${grp}`)
  }
}

assert.equal(normalizeRoleId('ML-SYSTEMS'), 'ml-systems')
assert.equal(normalizeRoleId('__proto__'), 'all')
assert.equal(normalizeRoleId('bogus'), 'all')

const cloudSorted = sortProjectsForRole(PROJECTS, 'cloud-infra')
assert.equal(cloudSorted.length, PROJECTS.length, 'Lens never hides projects')
assert.equal(cloudSorted[0].id, '006', 'Oplexa Multi-Cloud leads cloud-infra lens')
assert.equal(isProjectHighlighted('006', 'cloud-infra'), true)
assert.equal(isProjectHighlighted('003', 'cloud-infra'), false)
assert.equal(isSkillGroupHighlighted('CLOUD & INFRA', 'cloud-infra'), true)
assert.equal(isSkillGroupHighlighted('ML & AI', 'cloud-infra'), false)

console.log('test-roles: ALL PASS')
