import { z } from 'zod'

/** BCP 47 language tag with region, e.g. th-TH, pt-BR, pt-PT, zh-CN. New languages need no code change. */
export const localeSchema = z.string().regex(/^[a-z]{2,3}(?:-[A-Z][a-z]{3})?-[A-Z]{2}$/, '로케일은 ll-CC 형식이어야 합니다 (예: pt-BR)')
export const moduleSchema = z.enum(['alphabet', 'grammar', 'vocabulary', 'sentences', 'dialogues', 'readings'])
export const levelSchema = z.enum(['A1', 'A2', 'B1', 'B2', 'C1', 'C2'])
const id = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
const label = z.string().trim().min(1)
const path = z.string().regex(/^(?:[a-zA-Z0-9-]+\/)+[a-zA-Z0-9.-]+$/)

export const catalogSchema = z.object({
  schemaVersion: z.literal(1),
  languages: z.array(z.object({
    locale: localeSchema,
    /** Korean name */
    name: label,
    nativeName: label,
    /** ISO 3166-1 alpha-2 country code of the flag at media/flags/<flag>.svg */
    flag: z.string().regex(/^[a-z]{2}(?:-[a-z]+)?$/),
    /** Optional; currently unused (all flags share one neutral ring). */
    color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
    greeting: z.object({ text: label, translation: label, pronunciation: label.optional() }),
  })).min(1),
})

/**
 * Situational themes (카페, 숙소 …) shared by every language. A unit lists the themes it is useful
 * for — one unit can serve several. Titles, icons and situations (일상 · 여행) live in themes.ts.
 */
export const THEME_IDS = ['greetings', 'cafe', 'restaurant', 'shopping', 'money', 'transport', 'home-school', 'hobby', 'delivery', 'airport', 'lodging', 'sightseeing', 'health'] as const
export const themeSchema = z.enum(THEME_IDS)
export type ThemeId = z.infer<typeof themeSchema>

export const unitSchema = z.object({
  id, title: label, level: levelSchema,
  /** Optional grouping label used instead of the CEFR level on the module page (e.g. "HSK 1급"). */
  group: label.optional(), topic: label.optional(), description: label.optional(), path, count: z.number().int().positive(),
  /** Vocabulary units: how many example sentences the items carry (they also appear as sentences). */
  examples: z.number().int().positive().optional(),
  themes: z.array(themeSchema).min(1).refine((themes) => new Set(themes).size === themes.length, '같은 테마가 두 번 들어갔습니다.').optional(),
})
export const configSchema = z.object({
  schemaVersion: z.literal(1), locale: localeSchema, direction: z.enum(['ltr', 'rtl']),
  modules: z.array(z.object({ type: moduleSchema, title: label, description: label, units: z.array(unitSchema).min(1) })).min(1),
})

const details = z.union([
  z.strictObject({ locale: z.literal('th-TH'), consonantClass: z.enum(['middle', 'high', 'low']).optional(), tone: label.optional(), obsolete: z.boolean().optional() }),
  z.strictObject({ locale: z.literal('ru-RU'), stress: label.optional(), gender: z.enum(['masculine', 'feminine', 'neuter']).optional() }),
  z.strictObject({ locale: z.literal('fr-FR'), gender: z.enum(['masculine', 'feminine']).optional(), article: label.optional(), plural: label.optional() }),
  z.strictObject({ locale: z.literal('zh-CN'), pinyin: label, measureWord: label.optional() }),
  z.strictObject({ locale: z.enum(['es-ES', 'it-IT']), gender: z.enum(['masculine', 'feminine']).optional(), article: label.optional(), plural: label.optional() }),
  z.strictObject({ locale: z.literal('ar-SA'), gender: z.enum(['masculine', 'feminine']).optional() }),
])

export const exampleSchema = z.strictObject({ text: label, translation: label, pronunciation: label.optional() })

export const itemSchema = z.object({
  id, locale: localeSchema, type: moduleSchema, text: label, translation: label,
  pronunciation: label.optional(), tags: z.array(label).optional(), level: levelSchema,
  speechText: label.optional(), speaker: label.optional(),
  /** Whose speech this form is (Thai ครับ/ค่ะ, French Enchanté/Enchantée, Arabic …). */
  speakerGender: z.enum(['male', 'female']).optional(),
  image: z.object({ path, alt: label }).optional(), details: details.optional(),
  /** Short explanation shown when a card is expanded. */
  note: label.optional(),
  /** Example sentences using this item, playable when a card is expanded. */
  examples: z.array(exampleSchema).optional(),
}).superRefine((item, ctx) => {
  if (item.details && item.details.locale !== item.locale) {
    ctx.addIssue({ code: 'custom', path: ['details'], message: '언어 정보와 항목 로케일이 다릅니다.' })
  }
  if (item.type === 'dialogues' && !item.speaker) {
    ctx.addIssue({ code: 'custom', path: ['speaker'], message: '회화 발화에는 화자가 필요합니다.' })
  }
})

export const collectionSchema = z.object({
  schemaVersion: z.literal(1), id, title: label, level: levelSchema, group: label.optional(), topic: label.optional(), description: label.optional(),
  /** Grammar: explanation paragraphs and a short summary list. */
  explanation: z.array(label).optional(), points: z.array(label).optional(),
  /**
   * Alphabet: how the letter grid is drawn. `rows` lists item slugs (the ID after the unit ID) row by
   * row, with null for an empty cell, so a script keeps its traditional table (e.g. the kana あいうえお
   * grid). Items not in any row follow below the table.
   */
  layout: z.strictObject({
    columns: z.number().int().min(2).max(6),
    rows: z.array(z.array(z.string().min(1).nullable()).min(1)).optional(),
  }).optional(),
  items: z.array(itemSchema).min(1),
}).superRefine((unit, ctx) => {
  const slugs = new Set(unit.items.map((item) => item.id.slice(unit.id.length + 1)))
  const seen = new Set<string>()
  unit.layout?.rows?.forEach((row, index) => {
    if (row.length > unit.layout!.columns) ctx.addIssue({ code: 'custom', path: ['layout', 'rows', index], message: '한 줄의 칸 수가 columns보다 많습니다.' })
    for (const slug of row) {
      if (slug === null) continue
      if (!slugs.has(slug)) ctx.addIssue({ code: 'custom', path: ['layout', 'rows', index], message: `없는 항목입니다: ${slug}` })
      if (seen.has(slug)) ctx.addIssue({ code: 'custom', path: ['layout', 'rows', index], message: `두 번 들어간 항목입니다: ${slug}` })
      seen.add(slug)
    }
  })
})

export type Locale = z.infer<typeof localeSchema>
export type ModuleType = z.infer<typeof moduleSchema>
export type Level = z.infer<typeof levelSchema>
export type LessonItem = z.infer<typeof itemSchema>
export type Example = z.infer<typeof exampleSchema>
export type Collection = z.infer<typeof collectionSchema>
export type Catalog = z.infer<typeof catalogSchema>
export type Language = Catalog['languages'][number]
export type LanguageConfig = z.infer<typeof configSchema>
export type ModuleConfig = Omit<LanguageConfig['modules'][number], 'units'> & { units: Unit[] }
/** The manifest plus derived sentence units (see Unit). */
export type AppConfig = Omit<LanguageConfig, 'modules'> & { modules: ModuleConfig[] }
/**
 * A unit as the app sees it. Sentence units can be derived at runtime from other units instead
 * of a file of their own: the example sentences of a vocabulary unit, or a grammar unit's examples.
 * Their items keep stable IDs (`<word>~ex<n>`, or the grammar item's own ID) so records are shared.
 */
export type Unit = z.infer<typeof unitSchema> & { derived?: { kind: 'examples' | 'grammar'; unit: string } }
