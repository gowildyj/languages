import { catalogSchema, collectionSchema, configSchema } from '../../types/content.ts'
import type { AppConfig, Catalog, Collection, LanguageConfig, LessonItem, Locale, Unit } from '../../types/content.ts'

/** Resolves a public path against Vite's base so it works under GitHub Pages' /languages/. */
export const asset = (path: string) => import.meta.env.BASE_URL + path
export const flagUrl = (flag: string) => asset(`media/flags/${flag}.svg`)

const cache = new Map<string, Promise<unknown>>()
function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  let value = cache.get(key) as Promise<T> | undefined
  if (!value) {
    value = load()
    cache.set(key, value)
    value.catch(() => cache.delete(key))
  }
  return value
}

async function read(path: string): Promise<unknown> {
  // Revalidate with the server (a cheap 304 when unchanged) so a new deploy shows up without waiting out the HTTP cache.
  const response = await fetch(asset(path), { cache: 'no-cache' })
  if (!response.ok) throw new Error(`학습 데이터를 불러오지 못했습니다: ${path}`)
  return response.json()
}

/** Languages are listed in Korean alphabetical order (가나다) of their Korean names. */
export const sortLanguages = <T extends { name: string }>(languages: T[]) => [...languages].sort((a, b) => a.name.localeCompare(b.name, 'ko'))
export const loadCatalog = (): Promise<Catalog> => cached('catalog', async () => {
  const catalog = catalogSchema.parse(await read('data/languages.json'))
  return { ...catalog, languages: sortLanguages(catalog.languages) }
})
/** The manifest exactly as stored (CSV export/import works on this). */
export const loadLanguageFile = (locale: Locale): Promise<LanguageConfig> =>
  cached(`config:${locale}`, async () => configSchema.parse(await read(`data/languages/${locale}/config.json`)))
export const loadLanguage = (locale: Locale): Promise<AppConfig> => cached(`app-config:${locale}`, async () => withDerivedUnits(await loadLanguageFile(locale)))

/**
 * Adds derived sentence units after the sentence module's own units: the example sentences of
 * every vocabulary unit (단어 예문) and every grammar unit's examples (문법 예문).
 * Nothing is copied — the units load from their source files.
 */
export function withDerivedUnits(config: LanguageConfig): AppConfig {
  const units = (type: string) => config.modules.find((module) => module.type === type)?.units ?? []
  const examples: Unit[] = units('vocabulary').filter((unit) => unit.examples).map((unit) => ({
    id: `${unit.id}~ex`, title: unit.title, level: unit.level, group: unit.group ? `단어 예문 · ${unit.group}` : '단어 예문',
    topic: unit.topic, themes: unit.themes, description: `‘${unit.title}’ 단어에 딸린 예문`, path: `${unit.path}#examples`, count: unit.examples!,
    derived: { kind: 'examples', unit: unit.id },
  }))
  const grammar: Unit[] = units('grammar').map((unit) => ({
    id: `${unit.id}~ref`, title: unit.title, level: unit.level, group: '문법 예문', topic: unit.topic,
    description: '문법 단원의 예문', path: `${unit.path}#sentences`, count: unit.count, derived: { kind: 'grammar', unit: unit.id },
  }))
  return { ...config, modules: config.modules.map((module) => module.type === 'sentences' ? { ...module, units: [...module.units, ...examples, ...grammar] } : module) }
}

/** A word's example sentences as sentence items; `<word id>~ex<n>` matches the example's audio track ID. */
export const exampleItems = (items: LessonItem[]): LessonItem[] => items.flatMap((item) => (item.examples ?? []).map((example, index) => ({
  id: `${item.id}~ex${index}`, locale: item.locale, type: 'sentences' as const, level: item.level,
  text: example.text, translation: example.translation, pronunciation: example.pronunciation, note: `${item.text} · ${item.translation}`,
})))

/** Loads one unit file — units are fetched lazily, only when opened. Derived units (`path#kind`) load their source. */
export const loadUnit = (path: string): Promise<Collection> => cached(path, async () => {
  const [file, kind] = path.split('#')
  if (!kind) return collectionSchema.parse(await read(path))
  const source = await loadUnit(file)
  if (kind === 'examples') return { schemaVersion: 1, id: `${source.id}~ex`, title: source.title, level: source.level, group: source.group, topic: source.topic, items: exampleItems(source.items) }
  return { schemaVersion: 1, id: `${source.id}~ref`, title: source.title, level: source.level, topic: source.topic, items: source.items }
})
export const loadUnits = (paths: string[]) => Promise.all(paths.map(loadUnit))

/** Every unit of the given module types for one language (quiz and listening pools); each item once. */
export async function loadModuleItems(config: AppConfig, types: string[]) {
  const units = config.modules.filter((module) => types.includes(module.type)).flatMap((module) => module.units)
  const items = (await loadUnits(units.map((unit) => unit.path))).flatMap((collection) => collection.items)
  return [...new Map(items.map((item) => [item.id, item])).values()]
}

/**
 * Loads only the units that contain the given item IDs (item IDs start with their unit ID;
 * example sentences `<word>~ex<n>` live in their word's unit).
 * Returns the matching items in the given order, plus every item of those units for quiz options.
 */
export async function loadItemsByIds(locale: Locale, ids: string[]) {
  const config = await loadLanguageFile(locale)
  const units = config.modules.flatMap((module) => module.units).filter((unit) => ids.some((id) => id.startsWith(`${unit.id}-`)))
  const related = (await loadUnits(units.map((unit) => unit.path))).flatMap((unit) => [...unit.items, ...exampleItems(unit.items)])
  const byId = new Map(related.map((item) => [item.id, item]))
  return { items: ids.map((id) => byId.get(id)).filter((item): item is NonNullable<typeof item> => Boolean(item)), related }
}
