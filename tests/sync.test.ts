import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mergeRecords, sameRecords } from '../src/core/sync/merge.ts'
import type { LearningRecords } from '../src/core/progress/store.ts'

const base = (change: Partial<LearningRecords> = {}): LearningRecords => ({ favorites: [], marks: {}, heard: [], days: {}, stamps: {}, ...change })

test('favourites: newest change wins, so un-favouriting on one device sticks', () => {
  const phone = base({ favorites: ['a', 'b'], stamps: { 'fav:a': 100, 'fav:b': 100 } })
  const laptop = base({ favorites: ['b'], stamps: { 'fav:a': 200, 'fav:b': 100 } }) // removed 'a' later
  assert.deepEqual(mergeRecords(phone, laptop).favorites, ['b'])
  assert.deepEqual(mergeRecords(laptop, phone).favorites, ['b'])
})

test('favourites added on different devices are both kept; unstamped data is unioned', () => {
  const phone = base({ favorites: ['a'], stamps: { 'fav:a': 100 } })
  const laptop = base({ favorites: ['c', 'legacy'], stamps: { 'fav:c': 150 } })
  assert.deepEqual(mergeRecords(phone, laptop).favorites, ['a', 'c', 'legacy'])
})

test('marks: newest change wins per item', () => {
  const phone = base({ marks: { x: 'review', y: 'known' }, stamps: { 'mark:x': 300, 'mark:y': 100 } })
  const laptop = base({ marks: { x: 'known', y: 'review', z: 'known' }, stamps: { 'mark:x': 200, 'mark:y': 400 } })
  assert.deepEqual(mergeRecords(phone, laptop).marks, { x: 'review', y: 'review', z: 'known' })
})

test('daily counts take the larger value and heard is a union, so re-syncing never inflates', () => {
  const phone = base({ days: { '2026-12-01': 5, '2026-12-02': 3 }, heard: ['a'] })
  const laptop = base({ days: { '2026-12-02': 7 }, heard: ['b'] })
  const once = mergeRecords(phone, laptop)
  assert.deepEqual(once.days, { '2026-12-01': 5, '2026-12-02': 7 })
  assert.deepEqual(once.heard, ['a', 'b'])
  assert.ok(sameRecords(mergeRecords(once, laptop), once), 'merging again changes nothing')
})

test('the most recent lesson wins', () => {
  const phone = base({ recent: { locale: 'fr-FR', module: 'vocabulary', at: 10 } })
  const laptop = base({ recent: { locale: 'zh-CN', module: 'grammar', at: 20 } })
  assert.equal(mergeRecords(phone, laptop).recent?.locale, 'zh-CN')
})

test('quiz answer coverage syncs by the newest answer time per item', () => {
  const a = base({ quizAnswered: { a: 100, b: 200 } })
  const b = base({ quizAnswered: { a: 300, c: 400 } })
  const merged = mergeRecords(a, b)
  assert.deepEqual(merged.quizAnswered, { a: 300, b: 200, c: 400 })
  assert.ok(sameRecords(mergeRecords(merged, a), merged))
})
