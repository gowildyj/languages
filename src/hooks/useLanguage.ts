import { loadCatalog, loadLanguage, loadUnit } from '../core/content/load.ts'
import { localeSchema } from '../types/content.ts'
import type { AppConfig, Unit } from '../types/content.ts'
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
export function useUnit(config: AppConfig | undefined, type: string | undefined, unitId: string | undefined) {
  const module = config?.modules.find((entry) => entry.type === type)
  const unit = module?.units.find((entry) => entry.id === unitId)
  return { module, unit, collection: useResource(unit?.path, loadUnit) }
}

/**
 * Which item IDs belong to a unit (item IDs start with the unit ID). A word's example sentences
 * (`<word>~ex<n>`) belong to the derived example unit, not to the word's own unit.
 */
export function unitMatcher(unit: Pick<Unit, 'id' | 'derived'>) {
  const prefix = `${unit.derived?.unit ?? unit.id}-`
  return unit.derived?.kind === 'examples'
    ? (id: string) => id.startsWith(prefix) && id.includes('~ex')
    : (id: string) => id.startsWith(prefix) && !id.includes('~')
}

/** Learned count for a unit, from the manifest and learned (studied) IDs. */
export function unitProgress(unit: Pick<Unit, 'id' | 'count' | 'derived'>, learned: Set<string> | string[]) {
  const matches = unitMatcher(unit)
  let done = 0
  for (const id of learned) if (matches(id)) done += 1
  return { learned: Math.min(done, unit.count), total: unit.count }
}
