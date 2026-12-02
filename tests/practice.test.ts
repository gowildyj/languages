import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildQuiz } from '../src/core/practice/quiz.ts'
import { sanitize, streak } from '../src/core/progress/store.ts'
import type { LessonItem } from '../src/types/content.ts'

const item = (id: string, translation: string, type: LessonItem['type'] = 'vocabulary'): LessonItem =>
  ({ id, locale: 'fr-FR', type, text: id, translation, level: 'A1' })
const pool = ['물', '커피', '빵', '책', '집', '개'].map((meaning, index) => item(`w${index}`, meaning))

test('quiz questions have distinct options including the answer', () => {
  const quiz = buildQuiz(pool, 5)
  assert.equal(quiz.length, 5)
  for (const question of quiz) {
    assert.equal(question.options.length, 4)
    assert.equal(new Set(question.options).size, 4)
    assert.equal(question.options[question.answer], question.item.translation)
  }
  assert.equal(new Set(quiz.map(({ item }) => item.id)).size, 5)
})

test('quiz needs enough distinct meanings', () => {
  assert.deepEqual(buildQuiz(pool.slice(0, 3)), [])
})

test('distractors prefer the same content type', () => {
  const mixed = [...pool.slice(0, 4), item('s1', '안녕하세요', 'sentences')]
  for (const question of buildQuiz(mixed, 10).filter(({ item }) => item.type === 'vocabulary')) {
    assert.ok(!question.options.includes('안녕하세요'))
  }
})

test('streak counts consecutive days ending today or yesterday', () => {
  const now = new Date(2026, 11, 2)
  assert.equal(streak({ '2026-12-02': 3, '2026-12-01': 1, '2026-11-30': 5, '2026-11-28': 1 }, now), 3)
  assert.equal(streak({ '2026-12-01': 1, '2026-11-30': 1 }, now), 2)
  assert.equal(streak({ '2026-11-29': 1 }, now), 0)
})

test('imported learning records are sanitised', () => {
  const records = sanitize({ favorites: ['a', 3, 'b'], marks: { a: 'known', b: 'bogus' }, days: { '2026-12-02': 4, nope: 1 }, heard: 'x', recent: { locale: 'fr-FR', module: 'sentences' } })
  assert.deepEqual(records.favorites, ['a', 'b'])
  assert.deepEqual(records.marks, { a: 'known' })
  assert.deepEqual(records.days, { '2026-12-02': 4 })
  assert.deepEqual(records.heard, [])
  assert.equal(records.recent?.module, 'sentences')
})
