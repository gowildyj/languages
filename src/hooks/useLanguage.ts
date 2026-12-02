import { useCallback } from 'react'
import { loadCatalog, loadCollections, loadLanguage } from '../core/content/load.ts'
import { localeSchema } from '../types/content.ts'
import type { LanguageConfig, ModuleType } from '../types/content.ts'
import { useResource } from './useResource.ts'

const catalogLoader = () => loadCatalog()
export const useCatalog = () => useResource('catalog', catalogLoader)

export function useLanguage(param: string | undefined) {
  const parsed = localeSchema.safeParse(param)
  const locale = parsed.success ? parsed.data : undefined
  const catalog = useCatalog()
  const config = useResource(locale, loadLanguage)
  const language = catalog.value?.languages.find((entry) => entry.locale === locale)
  return { locale, catalog, config, language, invalid: !locale || (catalog.value && !language) }
}

export function useModule(config: LanguageConfig | undefined, type: ModuleType | string | undefined) {
  const module = config?.modules.find((entry) => entry.type === type)
  const key = module ? module.collections.join('|') : undefined
  const loader = useCallback((joined: string) => loadCollections(joined.split('|')), [])
  return { module, collections: useResource(key, loader) }
}
