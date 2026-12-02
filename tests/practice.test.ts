import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildQuiz, gradeWritten } from '../src/core/practice/quiz.ts'
import { sanitize, streak } from '../src/core/progress/store.ts'
import type { LessonItem } from '../src/types/content.ts'

const item = (id: string, translation: string, type: LessonItem['type'] = 'vocabulary', text = id): LessonItem =>
  ({ id, locale: 'fr-FR', type, text, translation, level: 'A1' })
const pool = ['물', '커피', '빵', '책', '집', '개'].map((meaning, index) => item(`w${index}`, meaning))

test('choice questions have 4 distinct options including the answer', () => {
  const quiz = buildQuiz(pool, ['listen-meaning', 'meaning-pick'], 5)
  assert.equal(quiz.length, 5)
  for (const question of quiz) {
    assert.equal(question.options.length, 4)
    assert.equal(new Set(question.options).size, 4)
    const expected = question.mode === 'meaning-pick' ? question.item.text : question.item.translation
    assert.equal(question.options[question.answer], expected)
  }
})

test('written questions have no options', () => {
  for (const question of buildQuiz(pool, ['dictation'], 3)) {
    assert.equal(question.options.length, 0)
    assert.equal(question.answer, -1)
  }
})

test('quiz needs enough distinct meanings and at least one mode', () => {
  assert.deepEqual(buildQuiz(pool.slice(0, 3), ['read-meaning']), [])
  assert.deepEqual(buildQuiz(pool, []), [])
})

test('distractors prefer the same content type', () => {
  const mixed = [...pool.slice(0, 4), item('s1', '안녕하세요', 'sentences')]
  for (const question of buildQuiz(mixed, ['read-meaning'], 10).filter(({ item }) => item.type === 'vocabulary')) {
    assert.ok(!question.options.includes('안녕하세요'))
  }
})

test('written answers ignore case, spacing and punctuation; accents are a hint', () => {
  const french = item('f', '커피 한 잔 주세요.', 'sentences', 'Un café, s’il vous plaît.')
  assert.equal(gradeWritten(french, 'un café sil vous plaît'), 'correct')
  assert.equal(gradeWritten(french, 'Un cafe, s’il vous plait'), 'accents')
  assert.equal(gradeWritten(french, 'Un thé'), 'wrong')
  assert.equal(gradeWritten(french, '   '), 'wrong')
})

test('Thai tone marks are not optional accents', () => {
  const thai: LessonItem = { id: 't', locale: 'th-TH', type: 'vocabulary', text: 'น้ำ', translation: '물', level: 'A1' }
  assert.equal(gradeWritten(thai, 'น้ำ'), 'correct')
  assert.equal(gradeWritten(thai, 'นำ'), 'wrong')
})

test('Chinese accepts hanzi or pinyin with or without tones', () => {
  const water: LessonItem = { id: 'z', locale: 'zh-CN', type: 'vocabulary', text: '水', translation: '물', level: 'A1', pronunciation: 'shuǐ', details: { locale: 'zh-CN', pinyin: 'shuǐ' } }
  assert.equal(gradeWritten(water, '水'), 'correct')
  assert.equal(gradeWritten(water, 'shuǐ'), 'correct')
  assert.equal(gradeWritten(water, 'shui'), 'correct')
  assert.equal(gradeWritten(water, 'shu'), 'wrong')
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
