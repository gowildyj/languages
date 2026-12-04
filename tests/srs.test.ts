import assert from 'node:assert/strict'
import { test } from 'node:test'
import { answer, DAY, isDue, KNOWN_LEVEL, mergeSrs, onMark, sanitizeSrs, schedule, startOfDay } from '../src/core/progress/srs.ts'
import { mergeRecords } from '../src/core/sync/merge.ts'
import { dueIds } from '../src/hooks/useReview.ts'
import type { LearningRecords } from '../src/core/progress/store.ts'

const day1 = new Date(2026, 11, 1, 9).getTime()
const day2 = day1 + DAY
const day5 = day1 + 4 * DAY

test('an unknown item is due today and needs correct answers on two separate days to become known', () => {
  const start = onMark(undefined, 'review', day1)!
  assert.equal(start.level, 0)
  assert.ok(isDue(start, day1))
  const first = answer(start, true, 1, day1)
  assert.equal(first.entry!.level, 1)
  assert.equal(first.known, false)
  assert.equal(first.entry!.due, startOfDay(day2))
  // Same day again: not due yet, nothing changes (no cramming).
  const again = answer(first.entry, true, 1, day1 + 60_000)
  assert.equal(again.entry, first.entry)
  const second = answer(first.entry, true, 1, day2)
  assert.equal(second.entry!.level, KNOWN_LEVEL)
  assert.equal(second.known, true)
  assert.equal(second.entry!.due, startOfDay(day2) + 3 * DAY)
})

test('a typed answer counts double, so one correct typed answer makes it known', () => {
  const result = answer(onMark(undefined, 'review', day1), true, 2, day1)
  assert.equal(result.known, true)
  assert.equal(result.entry!.level, 2)
})

test('a wrong answer resets to level 0, due today', () => {
  const result = answer({ level: 4, due: day1, at: day1 }, false, 1, day5)
  assert.deepEqual(result.entry, { level: 0, due: startOfDay(day5), at: day5 })
})

test('items never put in review are not touched by correct answers', () => {
  assert.deepEqual(answer(undefined, true, 2, day1), { entry: undefined, known: false })
})

test('explicit marks: 알아요 schedules a later check, 새 항목 clears the schedule', () => {
  assert.deepEqual(onMark(undefined, 'known', day1), { level: KNOWN_LEVEL, due: schedule(KNOWN_LEVEL, day1), at: day1 })
  const notDue = { level: 3, due: day5, at: day1 }
  assert.equal(onMark(notDue, 'known', day2), notDue)
  assert.equal(onMark(notDue, 'known', day5)!.level, 4)
  assert.equal(onMark(notDue, 'new', day2), undefined)
})

test('intervals grow and cap at the longest one', () => {
  assert.equal(schedule(99, day1), startOfDay(day1) + 120 * DAY)
})

test('sanitize drops malformed entries; merge keeps the newest per item, also through sync', () => {
  assert.deepEqual(sanitizeSrs({ a: { level: 1, due: 1, at: 1 }, b: { level: 'x' }, c: null }), { a: { level: 1, due: 1, at: 1 } })
  const phone = { a: { level: 1, due: 10, at: 100 }, b: { level: 2, due: 10, at: 300 } }
  const laptop = { a: { level: 0, due: 5, at: 200 }, b: { level: 0, due: 5, at: 50 } }
  assert.deepEqual(mergeSrs(phone, laptop), { a: laptop.a, b: phone.b })
  const base = (srs: LearningRecords['srs']): LearningRecords => ({ favorites: [], marks: {}, heard: [], days: {}, stamps: {}, srs })
  assert.deepEqual(mergeRecords(base(phone), base(laptop)).srs, { a: laptop.a, b: phone.b })
})

test('today’s review lists due items first by due time, plus legacy unknown items without a schedule', () => {
  const ids = dueIds({ marks: { legacy: 'review', later: 'known' }, srs: { b: { level: 1, due: day2, at: 0 }, a: { level: 0, due: day1, at: 0 }, later: { level: 2, due: day5, at: 0 } } }, day2)
  assert.deepEqual(ids, ['a', 'b', 'legacy'])
})
