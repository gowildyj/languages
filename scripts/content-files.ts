import { readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { audioManifestSchema, catalogSchema, collectionSchema, configSchema } from '../src/types/content.ts'

export async function json(path: string): Promise<unknown> {
  return JSON.parse(await readFile(join('public', path), 'utf8'))
}

export async function exists(path: string) {
  return (await stat(join('public', path)).catch(() => undefined))?.isFile() ?? false
}

export async function contentFiles() {
  const catalog = catalogSchema.parse(await json('data/languages.json'))
  const seen = new Set<string>()
  function register(id: string) {
    if (seen.has(id)) throw new Error(`중복 ID: ${id}`)
    seen.add(id)
  }
  const collections = []
  for (const language of catalog.languages) {
    register(language.locale)
    const config = configSchema.parse(await json(`data/languages/${language.locale}/config.json`))
    if (config.locale !== language.locale) throw new Error(`설정 로케일 불일치: ${language.locale}`)
    const modules = new Set<string>()
    for (const module of config.modules) {
      if (modules.has(module.type)) throw new Error(`중복 모듈: ${module.type}`)
      modules.add(module.type)
      if (!module.path.startsWith(`data/languages/${config.locale}/${module.type}/`)) throw new Error(`모듈 경로 불일치: ${module.path}`)
      const collection = collectionSchema.parse(await json(module.path))
      register(collection.id)
      for (const item of collection.items) {
        register(item.id)
        if (item.locale !== config.locale || item.type !== module.type) throw new Error(`항목 로케일 또는 유형 불일치: ${item.id}`)
      }
      collections.push(collection)
    }
  }
  return collections.flatMap((collection) => collection.items)
}

export async function audioManifest() {
  return audioManifestSchema.parse(await json('media/audio/manifest.json'))
}
