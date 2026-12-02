import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createUpdater, versionLabel } from '../src/core/update/updater.ts'

const current = { version: 'abc1234-202612020000', commit: 'abc1234', builtAt: '2026-12-02T00:00:00.000Z' }

test('same version reports latest; a different one reports available', async () => {
  let remote = current
  const updater = createUpdater(current, async () => remote)
  assert.equal((await updater.check()).status, 'latest')
  remote = { ...current, version: 'def5678-202612030000', commit: 'def5678' }
  const state = await updater.check()
  assert.equal(state.status, 'available')
  assert.equal(state.latest?.commit, 'def5678')
})

test('network or format errors never claim an update', async () => {
  const failing = createUpdater(current, async () => { throw new Error('offline') })
  assert.equal((await failing.check()).status, 'error')
  const malformed = createUpdater(current, async () => ({}) as typeof current)
  assert.equal((await malformed.check()).status, 'error')
})

test('concurrent checks share one request', async () => {
  let calls = 0
  const updater = createUpdater(current, async () => { calls += 1; return current })
  await Promise.all([updater.check(), updater.check(), updater.check()])
  assert.equal(calls, 1)
})

test('version label shows the build time, never the commit', () => {
  const label = versionLabel(current)
  assert.match(label, /^2026\.12\.[12] \d{2}:\d{2}$/)
  assert.ok(!label.includes('abc1234'))
})
