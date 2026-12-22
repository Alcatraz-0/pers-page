import assert from 'node:assert/strict'
import { VFS_HOME, resolvePath, listDir, readFile, buildTree, completePath, formatPromptPath } from '../src/os/vfs.js'
import { PROJECTS, RESEARCH, SKILL_GROUPS } from '../src/data/index.js'

// 1. Path resolution & traversal clamping
assert.equal(resolvePath(VFS_HOME, ''), VFS_HOME)
assert.equal(resolvePath(VFS_HOME, '~'), VFS_HOME)
assert.equal(resolvePath(VFS_HOME, '~/projects'), '/home/anand/projects')
assert.equal(resolvePath('/home/anand/projects', '..'), VFS_HOME)
assert.equal(resolvePath(VFS_HOME, '../../../../../../etc/passwd'), '/etc/passwd')

// 2. ls hides dotfiles by default and shows .secret with -a
const lsDefault = listDir(VFS_HOME)
assert.equal(lsDefault.ok, true)
assert.ok(!lsDefault.entries.some(e => e.name === '.secret'), 'hidden file must be omitted without -a')
assert.ok(lsDefault.entries.some(e => e.name === 'projects' && e.type === 'dir'))

const lsAll = listDir(VFS_HOME, '', { all: true })
assert.ok(lsAll.entries.some(e => e.name === '.secret'), 'ls -a must reveal .secret')

// 3. Derived dirs match data/index.js counts exactly
assert.equal(listDir(VFS_HOME, 'projects').entries.length, PROJECTS.length)
assert.equal(listDir(VFS_HOME, 'research').entries.length, RESEARCH.length)
assert.equal(listDir(VFS_HOME, 'skills').entries.length, SKILL_GROUPS.length)

// 4. cat reads files & rejects directories/missing files
const about = readFile(VFS_HOME, 'about.txt')
assert.equal(about.ok, true)
assert.ok(about.content.includes('ANAND MEENA'))

const secret = readFile(VFS_HOME, '.secret')
assert.equal(secret.ok, true)
assert.ok(secret.content.includes('Konami'))

assert.equal(readFile(VFS_HOME, 'projects').ok, false)
assert.equal(readFile(VFS_HOME, 'does-not-exist').ok, false)

// 5. tree & autocomplete & prompt formatting
const tree = buildTree(VFS_HOME)
assert.equal(tree.ok, true)
assert.ok(tree.lines.some(l => l.includes('projects/')))

const comp = completePath(VFS_HOME, 'proj')
assert.deepEqual(comp, ['projects/'])
assert.equal(formatPromptPath('/home/anand/projects'), '~/projects')

console.log('test-vfs: ALL PASS')
