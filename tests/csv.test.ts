import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { contentToRows, csvToRows, parseCsv, planImport, toCsv } from '../src/core/content/csv.ts'
import type { CsvRow } from '../src/core/content/csv.ts'
import { collectionSchema, configSchema } from '../src/types/content.ts'
import type { Collection, LanguageConfig } from '../src/types/content.ts'

const read = (path: string) => JSON.parse(readFileSync(join('public', path), 'utf8'))
function load(locale: string) {
  const config = configSchema.parse(read(`data/languages/${locale}/config.json`))
  const units = new Map<string, Collection>(config.modules.flatMap((module) => module.units).map((unit) => [unit.path, collectionSchema.parse(read(unit.path))]))
  return { configs: new Map<string, LanguageConfig>([[locale, config]]), units, config }
}

test('CSV parser handles quotes, commas, line breaks and the Excel BOM', () => {
  const rows = parseCsv('\uFEFFa,b,c\r\n"x, y","say ""hi""","line1\nline2"\r\n')
  assert.deepEqual(rows, [['a', 'b', 'c'], ['x, y', 'say "hi"', 'line1\nline2']])
  const round = csvToRows(toCsv([{ locale: 'fr-FR', text: 'Un café, s’il vous plaît.', note: 'two\nlines', translation: ' "quoted" ' }]))
  assert.equal(round.rows[0].text, 'Un café, s’il vous plaît.')
  assert.equal(round.rows[0].note, 'two\nlines')
})

for (const locale of ['th-TH', 'ru-RU', 'fr-FR', 'zh-CN', 'en-US', 'es-ES', 'it-IT', 'ja-JP', 'ar-SA', 'vi-VN']) {
  test(`${locale}: exporting and importing unchanged content changes no file`, () => {
    const { configs, units, config } = load(locale)
    const { rows } = csvToRows(toCsv(contentToRows(config, [...units.values()])))
    const plan = planImport(rows, configs, units)
    assert.deepEqual(plan.errors, [])
    assert.equal(plan.files.size, 0)
    assert.ok(plan.changes.every((change) => change.status === 'same'))
  })
}

test('editing: add a word without an ID, edit one, delete one, add a new unit', () => {
  const { configs, units, config } = load('fr-FR')
  const rows = contentToRows(config, [...units.values()]).filter((row) => row.unit_id === 'fr-vocabulary-food')
  const edited: CsvRow[] = [
    ...rows.filter((row) => row.item_slug !== 'bread').map((row) => row.item_slug === 'water' ? { ...row, note: '셀 수 없는 명사예요.' } : row),
    { locale: 'fr-FR', module: 'vocabulary', unit_id: 'fr-vocabulary-food', text: 'le thé', translation: '차', pronunciation: '/lə te/', gender: 'masculine', article: 'le' },
    { locale: 'fr-FR', module: 'vocabulary', unit_id: 'fr-vocabulary-colors', unit_title: '색깔', unit_level: 'A1', unit_topic: '색', item_slug: 'red', text: 'rouge', translation: '빨간색', gender: 'masculine' },
  ]
  const plan = planImport(edited, configs, units)
  assert.deepEqual(plan.errors, [])
  const food = plan.changes.find((change) => change.id === 'fr-vocabulary-food')!
  assert.deepEqual({ status: food.status, added: food.added, changed: food.changed, removed: food.removed }, { status: 'changed', added: 1, changed: 1, removed: 1 })
  const foodFile = JSON.parse(plan.files.get('public/data/languages/fr-FR/vocabulary/food.json')!) as Collection
  assert.ok(foodFile.items.some((item) => item.id === 'fr-vocabulary-food-n1' && item.text === 'le thé'), 'new word gets a generated stable ID')
  assert.ok(plan.files.has('public/data/languages/fr-FR/vocabulary/colors.json'))
  const nextConfig = JSON.parse(plan.files.get('public/data/languages/fr-FR/config.json')!) as LanguageConfig
  const vocab = nextConfig.modules.find((module) => module.type === 'vocabulary')!
  assert.equal(vocab.units.find((unit) => unit.id === 'fr-vocabulary-food')?.count, 4)
  assert.equal(vocab.units.at(-1)?.id, 'fr-vocabulary-colors')
  assert.ok(!plan.files.has('public/data/languages/fr-FR/vocabulary/people.json'), 'units not in the CSV are untouched')
})

test('a row without its slug keeps the existing ID when the text matches', () => {
  const { configs, units, config } = load('fr-FR')
  const rows = contentToRows(config, [...units.values()]).filter((row) => row.unit_id === 'fr-vocabulary-food').map((row) => ({ ...row, item_slug: '' }))
  const plan = planImport(rows, configs, units)
  assert.equal(plan.files.size, 0)
})

test('errors name the CSV line and nothing is written', () => {
  const { configs, units } = load('fr-FR')
  const plan = planImport([
    { locale: 'fr-FR', module: 'vocabulary', unit_id: 'fr-vocabulary-food', unit_title: '음식', text: 'le thé', translation: '' },
    { locale: 'xx-XX', module: 'vocabulary', unit_id: 'x', text: 'a', translation: 'b' },
    { locale: 'fr-FR', module: 'poems', unit_id: 'x', text: 'a', translation: 'b' },
  ], configs, units)
  assert.equal(plan.files.size, 0)
  assert.ok(plan.errors.some((error) => error.row === 2 && /translation/.test(error.message)))
  assert.ok(plan.errors.some((error) => error.row === 3 && /등록되지 않은 언어/.test(error.message)))
  assert.ok(plan.errors.some((error) => error.row === 4 && /알 수 없는 모듈/.test(error.message)))
})

test('alphabet layout rows must name existing items once', () => {
  const unit = (rows: (string | null)[][]) => collectionSchema.safeParse({
    schemaVersion: 1, id: 'ja-alphabet-x', title: 't', level: 'A1', layout: { columns: 5, rows },
    items: ['a', 'i'].map((slug) => ({ id: `ja-alphabet-x-${slug}`, locale: 'ja-JP', type: 'alphabet', level: 'A1', text: slug, translation: slug })),
  }).success
  assert.ok(unit([['a', null, 'i']]))
  assert.ok(!unit([['a', 'u']]), 'unknown slug')
  assert.ok(!unit([['a'], ['a']]), 'repeated slug')
  assert.ok(!unit([['a', null, null, null, null, 'i']]), 'more cells than columns')
})

test('unit themes go through the CSV: set, kept when empty, unknown ones rejected', () => {
  const { configs, units, config } = load('fr-FR')
  const rows = contentToRows(config, [...units.values()]).filter((row) => row.unit_id === 'fr-vocabulary-food')
  assert.equal(rows[0].unit_themes, 'cafe, restaurant')
  const themesOf = (plan: ReturnType<typeof planImport>) => (JSON.parse(plan.files.get('public/data/languages/fr-FR/config.json')!) as LanguageConfig)
    .modules.find((module) => module.type === 'vocabulary')!.units.find((unit) => unit.id === 'fr-vocabulary-food')!.themes
  assert.deepEqual(themesOf(planImport([{ ...rows[0], unit_themes: 'restaurant, shopping' }, ...rows.slice(1)], configs, units)), ['restaurant', 'shopping'])
  const kept = planImport([{ ...rows[0], unit_themes: '', note: '바뀐 설명' }, ...rows.slice(1)], configs, units)
  assert.deepEqual(kept.errors, [])
  assert.ok(!kept.files.has('public/data/languages/fr-FR/config.json'), 'an empty column leaves the manifest and its themes alone')
  const bad = planImport([{ ...rows[0], unit_themes: 'cafe, beach' }, ...rows.slice(1)], configs, units)
  assert.ok(bad.errors.some((error) => /알 수 없는 테마 beach/.test(error.message)))
})
