import { readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { catalogSchema, collectionSchema, configSchema } from '../src/types/content.ts'
import type { Collection } from '../src/types/content.ts'

export async function json(path: string): Promise<unknown> {
  return JSON.parse(await readFile(join('public', path), 'utf8'))
}

export async function exists(path: string) {
  return (await stat(join('public', path)).catch(() => undefined))?.isFile() ?? false
}

/**
 * Reads every registered language, module and unit and checks: schema, flag file, locale/type
 * consistency, manifest ↔ file agreement (id, title, level, count) and global ID uniqueness.
 * Item IDs must start with their unit ID so progress can be computed from the manifest alone.
 */
export async function contentFiles() {
  const catalog = catalogSchema.parse(await json('data/languages.json'))
  const seen = new Set<string>()
  function register(id: string, where: string) {
    if (seen.has(id)) throw new Error(`중복 ID: ${id} (${where})`)
    seen.add(id)
  }
  const collections: Collection[] = []
  for (const language of catalog.languages) {
    register(language.locale, 'languages.json')
    if (!await exists(`media/flags/${language.flag}.svg`)) throw new Error(`국기 파일 없음: media/flags/${language.flag}.svg`)
    const config = configSchema.parse(await json(`data/languages/${language.locale}/config.json`))
    if (config.locale !== language.locale) throw new Error(`설정 로케일 불일치: ${language.locale}`)
    const modules = new Set<string>()
    for (const module of config.modules) {
      if (modules.has(module.type)) throw new Error(`중복 모듈: ${language.locale}/${module.type}`)
      modules.add(module.type)
      for (const unit of module.units) {
        const where = unit.path
        if (!unit.path.startsWith(`data/languages/${config.locale}/${module.type}/`)) throw new Error(`단원 경로 불일치: ${where}`)
        let collection: Collection
        try { collection = collectionSchema.parse(await json(unit.path)) }
        catch (error) { throw new Error(`${where}: ${error instanceof Error ? error.message : error}`, { cause: error }) }
        if (collection.id !== unit.id) throw new Error(`단원 ID 불일치: manifest ${unit.id} ≠ 파일 ${collection.id}`)
        if (collection.title !== unit.title || collection.level !== unit.level) throw new Error(`단원 제목/레벨 불일치: ${unit.id}`)
        if (collection.items.length !== unit.count) throw new Error(`단원 항목 수 불일치: ${unit.id} manifest ${unit.count} ≠ 파일 ${collection.items.length}`)
        const examples = collection.items.reduce((sum, item) => sum + (item.examples?.length ?? 0), 0)
        if (module.type === 'vocabulary' ? (unit.examples ?? 0) !== examples : unit.examples !== undefined) throw new Error(`단원 예문 수 불일치: ${unit.id} manifest ${unit.examples ?? 0} ≠ 파일 ${examples}`)
        register(collection.id, where)
        for (const item of collection.items) {
          register(item.id, where)
          if (!item.id.startsWith(`${collection.id}-`)) throw new Error(`항목 ID는 단원 ID로 시작해야 합니다: ${item.id} (${collection.id}-…)`)
          if (item.locale !== config.locale || item.type !== module.type) throw new Error(`항목 로케일 또는 유형 불일치: ${item.id}`)
        }
        collections.push(collection)
      }
    }
  }
  return collections.flatMap((collection) => collection.items)
}
