import assert from 'node:assert/strict'
import { test } from 'node:test'
import { THEME_IDS } from '../src/types/content.ts'
import { THEMES, themesIn } from '../src/features/themes/meta.ts'

test('every theme id has a title and at least one situation', () => {
  for (const id of THEME_IDS) assert.ok(THEMES[id]?.title && THEMES[id].situations.length, id)
})

test('themesIn lists used themes in display order, filtered by situation', () => {
  const units = [{ themes: ['lodging' as const] }, { themes: ['cafe' as const, 'restaurant' as const] }, {}]
  assert.deepEqual(themesIn(units), ['cafe', 'restaurant', 'lodging'])
  assert.deepEqual(themesIn(units, 'daily'), ['cafe', 'restaurant'], 'lodging is travel only')
  assert.deepEqual(themesIn(units, 'travel'), ['cafe', 'restaurant', 'lodging'], 'a cafe dialogue is useful when travelling too')
})
