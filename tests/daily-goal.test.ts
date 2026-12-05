import assert from 'node:assert/strict'
import { test } from 'node:test'
import { languageDays, sanitize, streak, studiedIn } from '../src/core/progress/store.ts'

const studied = {
  '2026-12-05': ['zh-vocabulary-food-1', 'zh-vocabulary-food-2', 'es-sentences-cafe-1'],
  '2026-12-04': ['zh-dialogues-cafe-1'],
}

test('today counts only the language on screen', () => {
  assert.equal(studiedIn(studied, 'zh', '2026-12-05').length, 2)
  assert.equal(studiedIn(studied, 'es', '2026-12-05').length, 1)
  assert.equal(studiedIn(studied, 'fr', '2026-12-05').length, 0)
})

test('streak and week dots are per language, with older days filled from studied items', () => {
  const days = { '2026-12-05': 3, '2026-12-04': 1, 'zh:2026-12-05': 2, 'es:2026-12-05': 1, 'fr:2026-12-03': 1 }
  const now = new Date(2026, 11, 5)
  assert.equal(streak(languageDays(days, studied, 'zh'), now), 2)
  assert.equal(streak(languageDays(days, studied, 'es'), now), 1)
  assert.equal(streak(languageDays(days, studied, 'fr'), now), 0)
  assert.equal(streak(days, now), 2, 'the all-language record is unchanged')
})

test('per-language day keys survive sanitising; junk keys do not', () => {
  const { days } = sanitize({ days: { '2026-12-05': 1, 'zh:2026-12-05': 1, 'zh:yesterday': 1, 'x:y': 2 } })
  assert.deepEqual(days, { '2026-12-05': 1, 'zh:2026-12-05': 1 })
})
