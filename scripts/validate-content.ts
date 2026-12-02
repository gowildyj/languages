import { audioManifest, contentFiles, exists } from './content-files.ts'

const items = await contentFiles()
const lookup = new Map(items.map((item) => [item.id, item]))
const manifest = await audioManifest()
const usedAudio = new Set<string>()
for (const item of items) {
  const audio = manifest.entries[item.audioRef]
  if (!audio || audio.locale !== item.locale || !audio.path.startsWith(`media/audio/${item.locale}/`) || !await exists(audio.path)) {
    throw new Error(`음원 참조 오류: ${item.id}`)
  }
  usedAudio.add(item.audioRef)
  if (item.image && !await exists(item.image.path)) throw new Error(`이미지 참조 오류: ${item.id}`)
  for (const example of item.examples ?? []) {
    if (lookup.get(example)?.locale !== item.locale) throw new Error(`예문 참조 오류: ${item.id} → ${example}`)
  }
}
for (const ref of Object.keys(manifest.entries)) {
  if (!usedAudio.has(ref)) throw new Error(`사용하지 않는 음원 항목: ${ref}`)
}
console.log(`${items.length}개 학습 항목과 음원·이미지·예문 참조 검증 완료`)
