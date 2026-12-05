import { THEME_IDS, collectionSchema, configSchema, moduleSchema, unitSchema } from '../../types/content.ts'
import type { Collection, LanguageConfig, LessonItem, ModuleType } from '../../types/content.ts'

/**
 * Content ⇄ CSV. One row per learning item; unit fields repeat on each row of the unit
 * (the first non-empty value wins). Designed to round-trip: exporting and importing an
 * unchanged file produces identical JSON.
 */
export const CSV_COLUMNS = [
  'locale', 'module', 'unit_id', 'unit_title', 'unit_level', 'unit_group', 'unit_topic', 'unit_themes', 'unit_description', 'unit_explanation', 'unit_points',
  'item_slug', 'text', 'translation', 'pronunciation', 'speech_text', 'note', 'speaker', 'speaker_gender',
  'gender', 'article', 'stress', 'pinyin', 'measure_word', 'consonant_class', 'obsolete',
  'image', 'image_alt',
  'example1_text', 'example1_translation', 'example1_pronunciation',
  'example2_text', 'example2_translation', 'example2_pronunciation',
] as const
type Column = (typeof CSV_COLUMNS)[number]
export type CsvRow = Partial<Record<Column, string>>

/** Short guide shown in the app and docs. */
export const CSV_GUIDE: Partial<Record<Column, string>> = {
  locale: '언어 (예: fr-FR)', module: 'alphabet / grammar / vocabulary / sentences / dialogues', unit_id: '단원 ID (영문 소문자·숫자·하이픈, 예: fr-vocabulary-colors)',
  unit_title: '단원 제목 (단원의 첫 줄에만 적어도 돼요)', unit_level: 'A1~C2', unit_group: '묶음 이름 (예: HSK 1급, 비우면 레벨)',
  unit_themes: `상황 테마, 쉼표로 여러 개 (${THEME_IDS.join(', ')})`,
  unit_explanation: '문법 설명. 문단은 빈 줄로 구분', unit_points: '핵심 정리. 한 줄에 하나', item_slug: '항목 ID 끝부분. 비우면 자동 생성',
  pinyin: '중국어 병음. 비우면 pronunciation을 사용', speaker_gender: 'male / female', gender: 'masculine / feminine / neuter (단어)',
}

// ---------- CSV text ----------

export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  const source = text.replace(/^\uFEFF/, '')
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index]
    if (quoted) {
      if (char === '"' && source[index + 1] === '"') { field += '"'; index += 1 }
      else if (char === '"') quoted = false
      else field += char
    } else if (char === '"') quoted = true
    else if (char === ',') { row.push(field); field = '' }
    else if (char === '\n' || char === '\r') {
      if (char === '\r' && source[index + 1] === '\n') index += 1
      row.push(field); rows.push(row); row = []; field = ''
    } else field += char
  }
  if (field || row.length) { row.push(field); rows.push(row) }
  return rows.filter((cells) => cells.some((cell) => cell.trim()))
}

const quote = (value: string) => /[",\r\n]/.test(value) || value !== value.trim() ? `"${value.replaceAll('"', '""')}"` : value

/** CSV with a UTF-8 BOM so Excel opens Korean text correctly. */
export function toCsv(rows: CsvRow[]): string {
  const lines = [CSV_COLUMNS.join(','), ...rows.map((row) => CSV_COLUMNS.map((column) => quote(row[column] ?? '')).join(','))]
  return `\uFEFF${lines.join('\r\n')}\r\n`
}

export function csvToRows(text: string): { rows: CsvRow[]; unknownColumns: string[] } {
  const [header = [], ...body] = parseCsv(text)
  const names = header.map((name) => name.trim())
  const known = new Set<string>(CSV_COLUMNS)
  return {
    unknownColumns: names.filter((name) => name && !known.has(name)),
    rows: body.map((cells) => Object.fromEntries(names.map((name, index) => [name, (cells[index] ?? '').trim()]).filter(([name]) => known.has(name))) as CsvRow),
  }
}

// ---------- content → rows ----------

function itemRow(locale: string, module: ModuleType, unit: Collection, item: LessonItem, first: boolean, themes?: readonly string[]): CsvRow {
  const details = (item.details ?? {}) as Record<string, unknown>
  const text = (value: unknown) => (typeof value === 'string' ? value : value === true ? 'true' : '')
  const row: CsvRow = {
    locale, module, unit_id: unit.id, item_slug: item.id.slice(unit.id.length + 1),
    text: item.text, translation: item.translation, pronunciation: item.pronunciation, speech_text: item.speechText,
    note: item.note, speaker: item.speaker, speaker_gender: item.speakerGender,
    gender: text(details.gender), article: text(details.article), stress: text(details.stress),
    pinyin: details.pinyin !== item.pronunciation ? text(details.pinyin) : '', measure_word: text(details.measureWord),
    consonant_class: text(details.consonantClass), obsolete: text(details.obsolete),
    image: item.image?.path, image_alt: item.image?.alt,
  }
  item.examples?.slice(0, 2).forEach((example, index) => {
    row[`example${index + 1}_text` as Column] = example.text
    row[`example${index + 1}_translation` as Column] = example.translation
    row[`example${index + 1}_pronunciation` as Column] = example.pronunciation
  })
  if (first) Object.assign(row, {
    unit_title: unit.title, unit_level: unit.level, unit_group: unit.group, unit_topic: unit.topic, unit_themes: themes?.join(', '), unit_description: unit.description,
    unit_explanation: unit.explanation?.join('\n\n'), unit_points: unit.points?.join('\n'),
  })
  return row
}

export function contentToRows(config: LanguageConfig, units: Collection[]): CsvRow[] {
  const byId = new Map(units.map((unit) => [unit.id, unit]))
  return config.modules.flatMap((module) => module.units.flatMap((entry) => {
    const unit = byId.get(entry.id)
    return unit ? unit.items.map((item, index) => itemRow(config.locale, module.type, unit, item, index === 0, entry.themes)) : []
  }))
}

// ---------- rows → content ----------

const MODULE_META: Record<string, { title: string; description: string }> = {
  alphabet: { title: '문자', description: '글자와 소리를 하나씩 듣기' },
  grammar: { title: '문법', description: '규칙을 이해하고 예문으로 익히기' },
  vocabulary: { title: '단어', description: '주제별 단어와 예문' },
  sentences: { title: '문장', description: '바로 쓰는 표현' },
  dialogues: { title: '회화', description: '상황별 대화를 화자별로 듣기' },
  readings: { title: '읽기', description: '짧은 글 읽기' },
}

export type ImportIssue = { row?: number; message: string }
export type UnitChange = { locale: string; module: string; id: string; title: string; status: 'new' | 'changed' | 'same'; added: number; removed: number; changed: number; count: number }
export type ImportPlan = {
  /** Files to write: path under public/ → JSON text. Only changed files are included. */
  files: Map<string, string>
  changes: UnitChange[]
  errors: ImportIssue[]
  warnings: ImportIssue[]
}

const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`

const ITEM_ORDER = ['id', 'locale', 'type', 'level', 'text', 'translation', 'pronunciation', 'speechText', 'speaker', 'speakerGender', 'note', 'tags', 'details', 'image', 'examples']
const UNIT_ORDER = ['schemaVersion', 'id', 'title', 'level', 'group', 'topic', 'description', 'explanation', 'points', 'layout', 'items']
const ordered = (value: Record<string, unknown>, order: string[]) => Object.fromEntries([
  ...order.filter((key) => value[key] !== undefined).map((key) => [key, value[key]]),
  ...Object.keys(value).filter((key) => !order.includes(key) && value[key] !== undefined).map((key) => [key, value[key]]),
])
/** Fixed key order for unit files, so tools and hand edits produce minimal diffs. */
export const canonicalUnit = (unit: Collection | Record<string, unknown>) => {
  const value = unit as Record<string, unknown>
  // A details object with nothing but the locale carries no information.
  const clean = (item: Record<string, unknown>) => {
    const details = item.details as Record<string, unknown> | undefined
    return details && Object.keys(details).every((key) => key === 'locale') ? { ...item, details: undefined } : item
  }
  return ordered({ ...value, items: (value.items as Record<string, unknown>[]).map((item) => ordered(clean(item), ITEM_ORDER)) }, UNIT_ORDER)
}
export const unitJson = (unit: Collection | Record<string, unknown>) => json(canonicalUnit(unit))
const slugify = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/** The CSV has no layout columns, so a re-imported unit keeps its table; removed items leave an empty cell. */
function keepLayout(layout: NonNullable<Collection['layout']>, unitId: string, items: { id: string }[]): Collection['layout'] {
  const slugs = new Set(items.map((item) => item.id.slice(unitId.length + 1)))
  return layout.rows ? { ...layout, rows: layout.rows.map((row) => row.map((slug) => (slug && slugs.has(slug) ? slug : null))) } : layout
}

function buildDetails(locale: string, row: CsvRow): LessonItem['details'] | undefined {
  const entries = (pairs: [string, unknown][]) => Object.fromEntries(pairs.filter(([, value]) => value !== undefined && value !== ''))
  if (locale === 'zh-CN') { const pinyin = row.pinyin || row.pronunciation; return pinyin ? { locale, pinyin, ...entries([['measureWord', row.measure_word]]) } as LessonItem['details'] : undefined }
  const fields = locale === 'ru-RU' ? entries([['stress', row.stress], ['gender', row.gender]])
    : locale === 'fr-FR' || locale === 'es-ES' || locale === 'it-IT' ? entries([['gender', row.gender], ['article', row.article]])
      : locale === 'ar-SA' ? entries([['gender', row.gender]])
        : locale === 'th-TH' ? entries([['consonantClass', row.consonant_class], ['obsolete', row.obsolete === 'true' ? true : undefined]])
        : {}
  return Object.keys(fields).length ? { locale, ...fields } as LessonItem['details'] : undefined
}

/**
 * Turns rows into units and manifests. A unit present in the CSV is replaced as a whole by its
 * rows (rows removed from the CSV are deleted from that unit); units not in the CSV are untouched.
 * `existing` must hold every current unit of the affected languages (for IDs and the diff).
 */
/** Example sentences of a vocabulary unit (listed again as sentences, see withDerivedUnits). */
const exampleCount = (items: LessonItem[]) => items.reduce((sum, item) => sum + (item.examples?.length ?? 0), 0)

export function planImport(rows: CsvRow[], configs: Map<string, LanguageConfig>, existing: Map<string, Collection>): ImportPlan {
  const errors: ImportIssue[] = []
  const warnings: ImportIssue[] = []
  const files = new Map<string, string>()
  const changes: UnitChange[] = []
  type Draft = { locale: string; module: ModuleType; id: string; rows: { row: CsvRow; line: number }[] }
  const drafts = new Map<string, Draft>()

  rows.forEach((row, index) => {
    const line = index + 2
    const locale = row.locale ?? ''
    const module = moduleSchema.safeParse(row.module)
    if (!configs.has(locale)) return errors.push({ row: line, message: `등록되지 않은 언어: ${locale || '(비어 있음)'}` })
    if (!module.success) return errors.push({ row: line, message: `알 수 없는 모듈: ${row.module || '(비어 있음)'}` })
    if (!row.unit_id || !ID.test(row.unit_id)) return errors.push({ row: line, message: `단원 ID가 비었거나 형식이 틀렸어요: ${row.unit_id ?? ''}` })
    const key = `${locale}|${row.unit_id}`
    const draft = drafts.get(key) ?? { locale, module: module.data, id: row.unit_id, rows: [] }
    if (draft.module !== module.data) return errors.push({ row: line, message: `단원 ${row.unit_id}의 모듈이 줄마다 달라요` })
    draft.rows.push({ row, line })
    drafts.set(key, draft)
  })

  const nextConfigs = new Map([...configs].map(([locale, config]) => [locale, structuredClone(config)]))
  for (const draft of drafts.values()) {
    const config = nextConfigs.get(draft.locale)!
    let module = config.modules.find((entry) => entry.type === draft.module)
    const previousEntry = config.modules.flatMap((entry) => entry.units).find((unit) => unit.id === draft.id)
    if (previousEntry && !module?.units.includes(previousEntry)) { errors.push({ row: draft.rows[0].line, message: `단원 ${draft.id}는 다른 모듈에 이미 있어요` }); continue }
    const previous = previousEntry ? existing.get(previousEntry.path) : undefined
    const first = (column: Column) => draft.rows.map(({ row }) => row[column]).find((value) => value)
    const title = first('unit_title') ?? previous?.title
    const level = first('unit_level') ?? previous?.level ?? 'A1'
    if (!title) { errors.push({ row: draft.rows[0].line, message: `단원 ${draft.id}의 제목(unit_title)이 필요해요` }); continue }

    // Item IDs: explicit slug, else reuse the ID of an existing item with the same text, else a new numbered slug.
    const used = new Set<string>()
    const byText = new Map((previous?.items ?? []).map((item) => [item.text, item.id]))
    const items: unknown[] = []
    for (const { row, line } of draft.rows) {
      let id = row.item_slug ? `${draft.id}-${slugify(row.item_slug)}` : row.text ? byText.get(row.text) : undefined
      if (!id || used.has(id)) {
        // Smallest free n that no current or previous item used, so old progress never attaches to a new word.
        let n = 1
        while (used.has(`${draft.id}-n${n}`) || (previous?.items ?? []).some((item) => item.id === `${draft.id}-n${n}`)) n += 1
        id = `${draft.id}-n${n}`
      }
      if (used.has(id)) { errors.push({ row: line, message: `항목 ID가 겹쳐요: ${id}` }); continue }
      used.add(id)
      const examples = [1, 2].map((n) => ({ text: row[`example${n}_text` as Column], translation: row[`example${n}_translation` as Column], pronunciation: row[`example${n}_pronunciation` as Column] }))
        .filter((example) => example.text || example.translation)
        .map((example) => ({ text: example.text ?? '', translation: example.translation ?? '', ...(example.pronunciation ? { pronunciation: example.pronunciation } : {}) }))
      const details = buildDetails(draft.locale, row)
      const optional = (key: string, value: unknown) => (value === undefined || value === '' ? {} : { [key]: value })
      items.push({
        id, locale: draft.locale, type: draft.module, level, text: row.text ?? '', translation: row.translation ?? '',
        ...optional('pronunciation', row.pronunciation), ...optional('speechText', row.speech_text), ...optional('note', row.note),
        ...optional('speaker', row.speaker), ...optional('speakerGender', row.speaker_gender),
        ...(details ? { details } : {}),
        ...(row.image ? { image: { path: row.image, alt: row.image_alt ?? '' } } : {}),
        ...(examples.length ? { examples } : {}),
      })
    }
    const explanation = first('unit_explanation')?.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean)
    const points = first('unit_points')?.split('\n').map((part) => part.trim()).filter(Boolean)
    const unit = {
      schemaVersion: 1, id: draft.id, title, level, ...optional2('group', first('unit_group')), ...optional2('topic', first('unit_topic')),
      ...optional2('description', first('unit_description')), ...(explanation?.length ? { explanation } : {}), ...(points?.length ? { points } : {}),
      ...(previous?.layout ? { layout: keepLayout(previous.layout, draft.id, items as { id: string }[]) } : {}), items,
    }
    const parsed = collectionSchema.safeParse(unit)
    if (!parsed.success) {
      for (const issue of parsed.error.issues.slice(0, 5)) {
        const [, itemIndex, field] = issue.path
        const line = issue.path[0] === 'items' && typeof itemIndex === 'number' ? draft.rows[itemIndex]?.line : draft.rows[0].line
        errors.push({ row: line, message: `${draft.id}${field ? ` · ${COLUMN_OF[String(field)] ?? String(field)}` : ''}: ${koreanIssue(issue)}` })
      }
      continue
    }
    const path = previousEntry?.path ?? `data/languages/${draft.locale}/${draft.module}/${draft.id.replace(new RegExp(`^[a-z]+-${draft.module}-`), '') || draft.id}.json`
    // Themes live in the manifest; an empty column keeps the unit's current themes.
    const themeText = first('unit_themes')
    const themes = themeText ? themeText.split(/[,\s]+/).filter(Boolean) : previousEntry?.themes
    const bad = themeText?.split(/[,\s]+/).filter((theme) => theme && !(THEME_IDS as readonly string[]).includes(theme))
    if (bad?.length) { errors.push({ row: draft.rows[0].line, message: `${draft.id}: 알 수 없는 테마 ${bad.join(', ')}` }); continue }
    const entry = unitSchema.parse({ id: draft.id, title, level, ...optional2('group', first('unit_group')), ...optional2('topic', first('unit_topic')), ...optional2('description', first('unit_description')), path, count: parsed.data.items.length,
      ...(themes?.length ? { themes } : {}),
      ...(draft.module === 'vocabulary' && exampleCount(parsed.data.items) ? { examples: exampleCount(parsed.data.items) } : {}) })
    if (!module) {
      module = { type: draft.module, ...MODULE_META[draft.module], units: [] }
      config.modules.push(module)
    }
    if (previousEntry) module.units[module.units.indexOf(previousEntry)] = entry
    else module.units.push(entry)

    const itemKey = (item: LessonItem) => JSON.stringify(ordered(item as unknown as Record<string, unknown>, ITEM_ORDER))
    const before = new Map((previous?.items ?? []).map((item) => [item.id, itemKey(item)]))
    const after = parsed.data.items
    const added = after.filter((item) => !before.has(item.id)).length
    const changed = after.filter((item) => before.has(item.id) && before.get(item.id) !== itemKey(item)).length
    const removed = [...before.keys()].filter((id) => !after.some((item) => item.id === id)).length
    const text = unitJson(parsed.data)
    const status = !previous ? 'new' : unitJson(previous) === text ? 'same' : 'changed'
    if (status !== 'same') files.set(`public/${path}`, text)
    changes.push({ locale: draft.locale, module: draft.module, id: draft.id, title, status, added, removed, changed, count: after.length })
    for (const item of after) if (item.image && !item.image.alt) warnings.push({ message: `${item.id}: 이미지 대체 텍스트(image_alt)가 비어 있어요` })
  }

  // Global ID uniqueness within each affected language.
  for (const [locale, config] of nextConfigs) {
    const seen = new Map<string, string>()
    for (const entry of config.modules.flatMap((module) => module.units)) {
      const changedUnit = files.get(`public/${entry.path}`)
      const items = changedUnit ? (JSON.parse(changedUnit) as Collection).items : existing.get(entry.path)?.items ?? []
      for (const item of items) {
        if (seen.has(item.id)) errors.push({ message: `중복 항목 ID ${item.id} (${seen.get(item.id)}, ${entry.id})` })
        seen.set(item.id, entry.id)
      }
    }
    const parsed = configSchema.safeParse(config)
    if (!parsed.success) errors.push({ message: `${locale} config.json: ${parsed.error.issues[0]?.message}` })
    else if (json(parsed.data) !== json(configs.get(locale))) files.set(`public/data/languages/${locale}/config.json`, json(parsed.data))
  }
  return { files: errors.length ? new Map() : files, changes, errors, warnings }
}

/** Item field → CSV column name, so errors point at the column the learner edits. */
const COLUMN_OF: Record<string, string> = { speechText: 'speech_text', speakerGender: 'speaker_gender', image: 'image / image_alt', examples: 'example 열', details: 'gender / article / stress / pinyin …' }
function koreanIssue(issue: { code: string; message: string }) {
  switch (issue.code) {
    case 'too_small': return '비어 있어요'
    case 'invalid_value': case 'invalid_enum_value': case 'invalid_union': return '허용되지 않는 값이에요'
    case 'invalid_format': case 'invalid_string': return '형식이 맞지 않아요'
    case 'invalid_type': return '값이 없거나 형식이 맞지 않아요'
    default: return issue.message
  }
}

const optional2 = (key: string, value: string | undefined) => (value ? { [key]: value } : {})
