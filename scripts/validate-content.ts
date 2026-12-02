import { contentFiles, exists } from './content-files.ts'

const items = await contentFiles()
const lookup = new Map(items.map((item) => [item.id, item]))
for (const item of items) {
  if (item.image && !await exists(item.image.path)) throw new Error(`이미지 참조 오류: ${item.id}`)
  for (const example of item.examples ?? []) {
    if (lookup.get(example)?.locale !== item.locale) throw new Error(`예문 참조 오류: ${item.id} → ${example}`)
  }
}
console.log(`${items.length}개 학습 항목과 이미지·예문 참조 검증 완료`)
