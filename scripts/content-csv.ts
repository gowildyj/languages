import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { contentToRows, csvToRows, planImport, toCsv } from '../src/core/content/csv.ts'
import { catalogSchema, collectionSchema, configSchema } from '../src/types/content.ts'
import type { Collection, LanguageConfig } from '../src/types/content.ts'

/**
 * npm run export-csv -- <locale|all> [out.csv]
 * npm run import-csv -- <file.csv> [--dry-run]
 */
const read = async (path: string) => JSON.parse(await readFile(join('public', path), 'utf8'))
const catalog = catalogSchema.parse(await read('data/languages.json'))

async function load(locales: string[]) {
  const configs = new Map<string, LanguageConfig>()
  const units = new Map<string, Collection>()
  for (const locale of locales) {
    const config = configSchema.parse(await read(`data/languages/${locale}/config.json`))
    configs.set(locale, config)
    for (const unit of config.modules.flatMap((module) => module.units)) units.set(unit.path, collectionSchema.parse(await read(unit.path)))
  }
  return { configs, units }
}

const [command, target, ...rest] = process.argv.slice(2)
if (command === 'export') {
  const locales = !target || target === 'all' ? catalog.languages.map(({ locale }) => locale) : [target]
  const { configs, units } = await load(locales)
  const rows = [...configs.values()].flatMap((config) => contentToRows(config, [...units.values()]))
  const out = rest[0] ?? `content-${target ?? 'all'}.csv`
  await writeFile(out, toCsv(rows))
  console.log(`${rows.length}개 항목을 ${out}에 내보냈어요.`)
} else if (command === 'import' && target) {
  const { rows, unknownColumns } = csvToRows(await readFile(target, 'utf8'))
  if (unknownColumns.length) console.warn(`무시한 열: ${unknownColumns.join(', ')}`)
  const { configs, units } = await load(catalog.languages.map(({ locale }) => locale))
  const plan = planImport(rows, configs, units)
  for (const change of plan.changes) console.log(`${change.status.padEnd(7)} ${change.id} (${change.count}개: +${change.added} ~${change.changed} -${change.removed})`)
  for (const warning of plan.warnings) console.warn(`주의: ${warning.message}`)
  if (plan.errors.length) {
    for (const error of plan.errors) console.error(`${error.row ? `${error.row}행: ` : ''}${error.message}`)
    process.exit(1)
  }
  if (rest.includes('--dry-run')) { console.log(`(dry run) 바뀔 파일 ${plan.files.size}개`); process.exit(0) }
  for (const [path, text] of plan.files) { await mkdir(dirname(path), { recursive: true }); await writeFile(path, text) }
  console.log(`파일 ${plan.files.size}개를 썼어요. npm run validate-content로 확인하세요.`)
} else {
  console.error('사용법: npm run export-csv -- <locale|all> [out.csv]  /  npm run import-csv -- <file.csv> [--dry-run]')
  process.exit(1)
}
