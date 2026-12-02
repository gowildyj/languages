import { catalogSchema, collectionSchema, configSchema } from '../../types/content.ts'
import type { Catalog, Collection, LanguageConfig, Locale } from '../../types/content.ts'

/** Resolves a public path against Vite's base so it works under GitHub Pages' /languages/. */
export const asset = (path: string) => import.meta.env.BASE_URL + path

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

export const loadCatalog = (): Promise<Catalog> => cached('catalog', async () => catalogSchema.parse(await read('data/languages.json')))
export const loadLanguage = (locale: Locale): Promise<LanguageConfig> =>
  cached(`config:${locale}`, async () => configSchema.parse(await read(`data/languages/${locale}/config.json`)))
export const loadCollection = (path: string): Promise<Collection> => cached(path, async () => collectionSchema.parse(await read(path)))
export const loadCollections = (paths: string[]) => Promise.all(paths.map(loadCollection))

/** Loads every collection of every language — used by review to resolve favourite IDs. */
export async function loadEverything() {
  const catalog = await loadCatalog()
  return Promise.all(catalog.languages.map(async (language) => {
    const config = await loadLanguage(language.locale)
    const modules = await Promise.all(config.modules.map(async (module) => ({ module, collections: await loadCollections(module.collections) })))
    return { language, modules }
  }))
}
