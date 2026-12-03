import assert from 'node:assert/strict'
import { test } from 'node:test'
import { canonicalHskId, migrateHskRecords } from '../src/core/progress/hsk-migration.ts'
import type { LearningRecords } from '../src/core/progress/store.ts'

test('HSK old unit IDs, legacy IDs and split particles map to the same current item', () => {
  assert.equal(canonicalHskId('zh-vocabulary-hsk30-1-function-01-0030'), 'zh-vocabulary-hsk30-1-particles-0030')
  assert.equal(canonicalHskId('zh-vocabulary-hsk1-numbers-yi'), 'zh-vocabulary-hsk30-1-numerals-0254')
  assert.equal(canonicalHskId('zh-vocabulary-hsk30-1-numbers-01-0254~ex0'), 'zh-vocabulary-hsk30-1-numerals-0254~ex0')
  assert.equal(canonicalHskId('zh-vocabulary-hsk1-people-xiaojie'), 'zh-vocabulary-hsk1-people-xiaojie')
})

test('migration keeps latest marks and favourite removals, unions heard and is idempotent', () => {
  const legacy = 'zh-vocabulary-hsk1-numbers-yi'
  const old = 'zh-vocabulary-hsk30-1-numbers-01-0254'
  const current = 'zh-vocabulary-hsk30-1-numerals-0254'
  const data: LearningRecords = {
    favorites: [legacy], marks: { [legacy]: 'review', [old]: 'known' },
    heard: [legacy, old, current], days: { '2026-12-03': 9 },
    stamps: { ['fav:' + legacy]: 100, ['fav:' + current]: 200, ['mark:' + legacy]: 100, ['mark:' + old]: 300 },
  }
  const moved = migrateHskRecords(data)
  assert.deepEqual(moved.favorites, [])
  assert.deepEqual(moved.marks, { [current]: 'known' })
  assert.deepEqual(moved.heard, [current])
  assert.deepEqual(moved.days, data.days)
  assert.equal(moved.stamps['fav:' + current], 200)
  assert.deepEqual(migrateHskRecords(moved), moved)
})
