import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { unitJson } from '../src/core/content/csv.ts'
import { configSchema, catalogSchema } from '../src/types/content.ts'

/** Rewrites every unit file with the canonical key order used by the CSV importer. */
const catalog = catalogSchema.parse(JSON.parse(await readFile('public/data/languages.json', 'utf8')))
let changed = 0
for (const { locale } of catalog.languages) {
  const config = configSchema.parse(JSON.parse(await readFile(join('public/data/languages', locale, 'config.json'), 'utf8')))
  for (const unit of config.modules.flatMap((module) => module.units)) {
    const file = join('public', unit.path)
    const before = await readFile(file, 'utf8')
    const after = unitJson(JSON.parse(before))
    if (after !== before) { await writeFile(file, after); changed += 1 }
  }
}
console.log(`정렬한 단원 파일: ${changed}개`)
