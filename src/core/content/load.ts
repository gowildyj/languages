import { audioManifestSchema, catalogSchema, collectionSchema, configSchema } from '../../types/content.ts'
import type { Locale } from '../../types/content.ts'

export const asset = (path: string) => import.meta.env.BASE_URL + path

async function read(path: string): Promise<unknown> {
  const response = await fetch(asset(path))
  if (!response.ok) throw new Error('학습 데이터를 불러오지 못했습니다.')
  return response.json()
}

export async function loadCatalog() {
  return catalogSchema.parse(await read('data/languages.json'))
}
export async function loadLanguage(locale: Locale) {
  return configSchema.parse(await read(`data/languages/${locale}/config.json`))
}
export async function loadCollection(path: string) {
  return collectionSchema.parse(await read(path))
}
export async function loadAudioManifest() {
  return audioManifestSchema.parse(await read('media/audio/manifest.json')).entries
}
