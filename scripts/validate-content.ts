import { contentFiles, exists } from './content-files.ts'

const items = await contentFiles()
for (const item of items) {
  if (item.image && !await exists(item.image.path)) throw new Error(`이미지 참조 오류: ${item.id} → ${item.image.path}`)
}
console.log(`${items.length}개 학습 항목 검증 완료 (스키마, 단원 manifest, ID, 이미지, 국기)`)
