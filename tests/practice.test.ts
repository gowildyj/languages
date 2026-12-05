import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildQuiz, isCorrectWritten, resolveModes, shouldAutoGradeWritten } from '../src/core/practice/quiz.ts'
import { sanitize, streak } from '../src/core/progress/store.ts'
import type { LessonItem } from '../src/types/content.ts'

const item = (id: string, translation: string, type: LessonItem['type'] = 'vocabulary', text = id): LessonItem =>
  ({ id, locale: 'fr-FR', type, text, translation, level: 'A1' })
const pool = ['물', '커피', '빵', '책', '집', '개'].map((meaning, index) => item(`w${index}`, meaning))

test('question language × type resolves to the valid modes only', () => {
  assert.deepEqual(resolveModes('target', ['choice']), ['read-meaning'])
  assert.deepEqual(resolveModes('target', ['choice', 'choice-audio']), ['read-meaning', 'listen-meaning'])
  assert.deepEqual(resolveModes('target', ['written']), [], 'reading and writing the same language is not a question')
  assert.deepEqual(resolveModes('target', ['written-audio']), ['dictation'])
  assert.deepEqual(resolveModes('korean', ['choice', 'choice-audio', 'written', 'written-audio']), ['meaning-pick', 'meaning-audio-pick', 'meaning-write'])
  assert.deepEqual(resolveModes('random', ['written', 'written-audio']), ['dictation', 'meaning-write'])
})

test('choice questions have 4 distinct options including the answer', () => {
  const quiz = buildQuiz(pool, ['listen-meaning', 'meaning-pick', 'meaning-audio-pick'], 5)
  assert.equal(quiz.length, 5)
  for (const question of quiz) {
    assert.equal(question.options.length, 4)
    assert.equal(new Set(question.options.map(({ id }) => id)).size, 4)
    assert.equal(question.options[question.answer], question.item)
  }
})

test('written questions have no options', () => {
  for (const question of buildQuiz(pool, ['dictation'], 3)) {
    assert.equal(question.options.length, 0)
    assert.equal(question.answer, -1)
  }
})

test('small pools use fewer choices; one item requires a written mode', () => {
  assert.equal(buildQuiz(pool.slice(0, 3), ['read-meaning'], 'all').length, 3)
  assert.equal(buildQuiz(pool.slice(0, 3), ['read-meaning'])[0].options.length, 3)
  assert.deepEqual(buildQuiz(pool.slice(0, 1), ['read-meaning']), [])
  assert.equal(buildQuiz(pool.slice(0, 1), ['meaning-write'], 'all').length, 1)
  assert.deepEqual(buildQuiz(pool, []), [])
})

test('distractors prefer the same content type', () => {
  const mixed = [...pool.slice(0, 4), item('s1', '안녕하세요', 'sentences')]
  for (const question of buildQuiz(mixed, ['read-meaning'], 10).filter(({ item }) => item.type === 'vocabulary')) {
    assert.ok(!question.options.some(({ id }) => id === 's1'))
  }
})

test('typed answers ignore spaces, punctuation, case and accents', () => {
  assert.ok(isCorrectWritten(item('e', '어떻게 지내요?', 'sentences', 'How are you?'), 'Howareyou'))
  assert.ok(isCorrectWritten(item('g', '소년', 'vocabulary', 'garçon'), 'garcon'))
  assert.ok(isCorrectWritten(item('f', '커피 주세요', 'sentences', 'Un café, s’il vous plaît.'), 'un cafe sil vous plait'))
  assert.ok(!isCorrectWritten(item('t', '차', 'vocabulary', 'thé'), 'the café'))
  assert.ok(!isCorrectWritten(item('t', '차', 'vocabulary', 'thé'), '  '))
})

test('Thai tone marks still count', () => {
  const thai: LessonItem = { id: 't', locale: 'th-TH', type: 'vocabulary', text: 'น้ำ', translation: '물', level: 'A1' }
  assert.ok(isCorrectWritten(thai, 'น้ำ'))
  assert.ok(!isCorrectWritten(thai, 'นำ'))
})

test('Chinese accepts hanzi or pinyin with or without tones', () => {
  const water: LessonItem = { id: 'z', locale: 'zh-CN', type: 'vocabulary', text: '水', translation: '물', level: 'A1', pronunciation: 'shuǐ', details: { locale: 'zh-CN', pinyin: 'shuǐ' } }
  assert.ok(isCorrectWritten(water, '水'))
  assert.ok(isCorrectWritten(water, 'shuǐ'))
  assert.ok(isCorrectWritten(water, 'shui'))
  assert.ok(!isCorrectWritten(water, 'shu'))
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

test('unanswered items precede already answered ones, then oldest first; all includes every ID', () => {
  const history = { w0: 200, w1: 100 }
  const first = buildQuiz(pool, ['meaning-write'], 3, 4, () => 0.5, history)
  assert.ok(first.every(q => !(q.item.id in history)))
  const second = buildQuiz(pool, ['meaning-write'], 'all', 4, () => 0.5, history)
  assert.equal(second.length, 6)
  assert.deepEqual(second.slice(-2).map(q => q.item.id), ['w1', 'w0'])
  assert.equal(new Set(second.map(q => q.item.id)).size, 6)
  const sameMeaning = [...pool, item('w6', pool[0].translation)]
  assert.equal(buildQuiz(sameMeaning, ['read-meaning'], 'all').length, 7)
  const retry = buildQuiz(pool, ['read-meaning'], 'all', 4, () => 0.5, history, new Set(['w1']))
  assert.equal(retry.length, 1)
  assert.equal(retry[0].item.id, 'w1')
  assert.equal(retry[0].options.length, 4)
})

test('Chinese answer mode is explicit and pinyin distinguishes u from ü', () => {
  const green: LessonItem = { id: 'z', locale: 'zh-CN', type: 'vocabulary', text: '绿', translation: '초록색', level: 'A1', pronunciation: 'lǜ' }
  assert.ok(isCorrectWritten(green, '绿', 'hanzi'))
  assert.ok(!isCorrectWritten(green, 'lv', 'hanzi'))
  assert.ok(isCorrectWritten(green, 'lv', 'either'))
  assert.ok(isCorrectWritten(green, 'lü', 'either'))
  assert.ok(isCorrectWritten(green, 'lv4', 'either'))
  assert.ok(!isCorrectWritten(green, 'lu', 'either'))
})

test('Chinese auto grading respects answer mode and waits for IME composition to finish', () => {
  const hello: LessonItem = { id: 'z', locale: 'zh-CN', type: 'vocabulary', text: '你好', translation: '안녕하세요', level: 'A1', pronunciation: 'nǐ hǎo' }
  assert.ok(!shouldAutoGradeWritten(hello, 'nihao', 'hanzi', false))
  assert.ok(shouldAutoGradeWritten(hello, '你好', 'hanzi', false))
  assert.ok(shouldAutoGradeWritten(hello, 'nihao', 'either', false))
  assert.ok(shouldAutoGradeWritten(hello, '你好', 'either', false))
  for (const mode of ['hanzi', 'either'] as const) {
    assert.ok(!shouldAutoGradeWritten(hello, 'nihao', mode, true))
    assert.ok(!shouldAutoGradeWritten(hello, '你好', mode, true))
    assert.ok(!shouldAutoGradeWritten(hello, 'ni', mode, false))
  }
  assert.ok(shouldAutoGradeWritten(item('g', '소년', 'vocabulary', 'garçon'), 'garcon', 'hanzi', false))
})


test('written Arabic answers ignore vowel marks, tatweel and hamza seats on alif', () => {
  const word = { ...item('ar', '내일', 'vocabulary', 'غدًا'), locale: 'ar-SA' }
  assert.ok(isCorrectWritten(word, 'غدا'))
  assert.ok(isCorrectWritten({ ...word, text: 'أنا طالب.' }, 'انا طالب'))
  assert.ok(!isCorrectWritten(word, 'غد'))
})
