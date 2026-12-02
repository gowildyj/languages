import { loadCatalog, loadLanguage, loadUnit } from '../core/content/load.ts'
import { localeSchema } from '../types/content.ts'
import type { LanguageConfig } from '../types/content.ts'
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

/** Resolves module and unit from the manifest and lazily loads only that unit's file. */
export function useUnit(config: LanguageConfig | undefined, type: string | undefined, unitId: string | undefined) {
  const module = config?.modules.find((entry) => entry.type === type)
  const unit = module?.units.find((entry) => entry.id === unitId)
  return { module, unit, collection: useResource(unit?.path, loadUnit) }
}

/** Heard count for a unit, from the manifest and heard IDs (item IDs start with the unit ID). */
export function unitProgress(unitId: string, count: number, heard: Set<string> | string[]) {
  const prefix = `${unitId}-`
  let done = 0
  for (const id of heard) if (id.startsWith(prefix)) done += 1
  return { heard: Math.min(done, count), total: count }
}
