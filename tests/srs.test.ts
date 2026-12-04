import assert from 'node:assert/strict'
import { test } from 'node:test'
import { answer, DAY, isDue, KNOWN_LEVEL, mergeSrs, onMark, quizAnswer, sanitizeSrs, schedule, startOfDay } from '../src/core/progress/srs.ts'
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
  const ids = dueIds({ marks: { a: 'review', b: 'known', legacy: 'review', later: 'known' }, srs: { b: { level: 1, due: day2, at: 0 }, a: { level: 0, due: day1, at: 0 }, later: { level: 2, due: day5, at: 0 }, quiet: { level: 1, due: day1, at: 0 } } }, day2)
  assert.deepEqual(ids, ['a', 'b', 'legacy']) // 'quiet' (unmarked, quiz-only schedule) stays out of today's review
})

test('derived example units list a word’s examples as sentences with IDs matching their audio', async () => {
  const { exampleItems, withDerivedUnits } = await import('../src/core/content/load.ts')
  const { unitMatcher, unitProgress } = await import('../src/hooks/useLanguage.ts')
  const word = { id: 'fr-vocabulary-food-water', locale: 'fr-FR', type: 'vocabulary' as const, level: 'A1' as const, text: 'l’eau', translation: '물', examples: [{ text: 'Une bouteille d’eau.', translation: '물 한 병.' }] }
  assert.deepEqual(exampleItems([word]).map((item) => [item.id, item.type, item.text]), [['fr-vocabulary-food-water~ex0', 'sentences', 'Une bouteille d’eau.']])
  const unit = { id: 'fr-vocabulary-food', title: '음식', level: 'A1' as const, path: 'data/languages/fr-FR/vocabulary/food.json', count: 4, examples: 4 }
  const grammar = { id: 'fr-grammar-articles', title: '관사', level: 'A1' as const, path: 'data/languages/fr-FR/grammar/articles.json', count: 3 }
  const sentences = { id: 'fr-sentences-cafe', title: '카페', level: 'A1' as const, path: 'data/languages/fr-FR/sentences/cafe.json', count: 5 }
  const config = withDerivedUnits({ schemaVersion: 1, locale: 'fr-FR', direction: 'ltr', modules: [
    { type: 'vocabulary', title: '단어', description: '-', units: [unit] },
    { type: 'grammar', title: '문법', description: '-', units: [grammar] },
    { type: 'sentences', title: '문장', description: '-', units: [sentences] }] })
  const derived = config.modules[2].units
  assert.deepEqual(derived.map((entry) => [entry.id, entry.path, entry.count, entry.group]), [
    ['fr-sentences-cafe', sentences.path, 5, undefined],
    ['fr-vocabulary-food~ex', `${unit.path}#examples`, 4, '단어 예문'],
    ['fr-grammar-articles~ref', `${grammar.path}#sentences`, 3, '문법 예문']])
  // Examples count for the example unit only, not for the word's own unit (no false "complete").
  const learned = ['fr-vocabulary-food-water~ex0', 'fr-vocabulary-food-bread~ex0', 'fr-grammar-articles-le']
  assert.equal(unitProgress(unit, learned).learned, 0)
  assert.equal(unitProgress(derived[1], learned).learned, 2)
  assert.equal(unitProgress(derived[2], learned).learned, 1)
  assert.ok(unitMatcher(grammar)('fr-grammar-articles-le'))
})

test('items studied per day: union on merge, unique IDs, only recent days kept', async () => {
  const { mergeStudied, sanitizeStudied, isLetterId } = await import('../src/core/progress/studied.ts')
  assert.deepEqual(mergeStudied({ '2026-12-01': ['a', 'b'] }, { '2026-12-01': ['b', 'c'], '2026-12-02': ['d'] }), { '2026-12-02': ['d'], '2026-12-01': ['a', 'b', 'c'] })
  const many = Object.fromEntries(Array.from({ length: 40 }, (_, index) => [`2026-10-${String(index + 1).padStart(2, '0')}`.replace(/-(3[2-9]|4\d)$/, '-01'), ['x', 'x']]))
  const kept = sanitizeStudied(many)!
  assert.ok(Object.keys(kept).length <= 30)
  assert.ok(Object.values(kept).every((ids) => ids.length === 1))
  assert.equal(sanitizeStudied({ bad: ['a'], '2026-12-01': 'a' } as unknown)?.['2026-12-01'], undefined)
  assert.ok(isLetterId('th-alphabet-consonants-ko-kai'))
  assert.ok(!isLetterId('th-vocabulary-food-water'))
})

test('unmarked items: a typed answer makes them known at once; multiple choice needs two different days', () => {
  const typed = quizAnswer(undefined, undefined, 2, day1)
  assert.equal(typed.known, true)
  assert.deepEqual(typed.entry, { level: KNOWN_LEVEL, due: schedule(KNOWN_LEVEL, day1), at: day1 })
  const first = quizAnswer(undefined, 'new', 1, day1)
  assert.equal(first.known, false)
  assert.deepEqual(first.entry, { level: 1, due: startOfDay(day2), at: day1 })
  // Same day again: nothing changes.
  assert.equal(quizAnswer(first.entry, undefined, 1, day1 + 1000).entry, first.entry)
  const second = quizAnswer(first.entry, undefined, 1, day2)
  assert.equal(second.known, true)
  assert.equal(second.entry!.level, KNOWN_LEVEL)
  // A typed answer the same day as a choice answer also promotes at once.
  assert.equal(quizAnswer(first.entry, undefined, 2, day1 + 1000).known, true)
})

test('marked items follow the review schedule; known items stay known without reporting again', () => {
  const unknown = { level: 0, due: startOfDay(day1), at: day1 }
  assert.equal(quizAnswer(unknown, 'review', 1, day1).entry!.level, 1)
  assert.equal(quizAnswer(undefined, 'review', 2, day1).known, true) // legacy 몰라요 without schedule
  const notDue = { level: 1, due: startOfDay(day5), at: day1 }
  assert.equal(quizAnswer(notDue, 'review', 2, day2).entry, notDue)
  const known = { level: 2, due: startOfDay(day2), at: day1 }
  const result = quizAnswer(known, 'known', 1, day2)
  assert.equal(result.entry!.level, 3)
  assert.equal(result.known, false)
})
