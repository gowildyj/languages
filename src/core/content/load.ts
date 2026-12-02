import { catalogSchema, collectionSchema, configSchema } from '../../types/content.ts'
import type { Catalog, Collection, LanguageConfig, Locale } from '../../types/content.ts'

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
  const response = await fetch(asset(path))
  if (!response.ok) throw new Error(`학습 데이터를 불러오지 못했습니다: ${path}`)
  return response.json()
}

/** Languages are listed in Korean alphabetical order (가나다) of their Korean names. */
export const sortLanguages = <T extends { name: string }>(languages: T[]) => [...languages].sort((a, b) => a.name.localeCompare(b.name, 'ko'))
export const loadCatalog = (): Promise<Catalog> => cached('catalog', async () => {
  const catalog = catalogSchema.parse(await read('data/languages.json'))
  return { ...catalog, languages: sortLanguages(catalog.languages) }
})
export const loadLanguage = (locale: Locale): Promise<LanguageConfig> =>
  cached(`config:${locale}`, async () => configSchema.parse(await read(`data/languages/${locale}/config.json`)))
/** Loads one unit file — units are fetched lazily, only when opened. */
export const loadUnit = (path: string): Promise<Collection> => cached(path, async () => collectionSchema.parse(await read(path)))
export const loadUnits = (paths: string[]) => Promise.all(paths.map(loadUnit))

/** Every unit of the given module types for one language (quiz and listening pools). */
export async function loadModuleItems(config: LanguageConfig, types: string[]) {
  const units = config.modules.filter((module) => types.includes(module.type)).flatMap((module) => module.units)
  return (await loadUnits(units.map((unit) => unit.path))).flatMap((collection) => collection.items)
}

/** Every unit of every language — used by review to resolve saved IDs. */
export async function loadEverything() {
  const catalog = await loadCatalog()
  return Promise.all(catalog.languages.map(async (language) => {
    const config = await loadLanguage(language.locale)
    const units = await loadUnits(config.modules.flatMap((module) => module.units.map((unit) => unit.path)))
    return { language, items: units.flatMap((unit) => unit.items) }
  }))
}
