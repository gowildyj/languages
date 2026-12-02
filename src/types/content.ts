import { z } from 'zod'

export const localeSchema = z.enum(['th-TH', 'ru-RU', 'fr-FR', 'zh-CN'])
export const moduleSchema = z.enum(['alphabet', 'vocabulary', 'sentences', 'dialogues', 'grammar', 'readings'])
const id = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
const label = z.string().trim().min(1)
const path = z.string().regex(/^(?:[a-zA-Z0-9-]+\/)+[a-zA-Z0-9.-]+$/)

export const catalogSchema = z.object({
  schemaVersion: z.literal(1),
  languages: z.array(z.object({
    locale: localeSchema, name: label, nativeName: label, mark: label, description: label,
    greeting: z.object({ text: label, translation: label, pronunciation: label.optional() }),
  })).min(1),
})

export const configSchema = z.object({
  schemaVersion: z.literal(1), locale: localeSchema, direction: z.enum(['ltr', 'rtl']),
  modules: z.array(z.object({
    type: moduleSchema, title: label, description: label, collections: z.array(path).min(1),
  })).min(1),
})

const details = z.discriminatedUnion('locale', [
  z.strictObject({ locale: z.literal('th-TH'), consonantClass: z.enum(['middle', 'high', 'low']).optional(), tone: label.optional(), obsolete: z.boolean().optional() }),
  z.strictObject({ locale: z.literal('ru-RU'), stress: label.optional(), gender: z.enum(['masculine', 'feminine', 'neuter']).optional() }),
  z.strictObject({ locale: z.literal('fr-FR'), gender: z.enum(['masculine', 'feminine']).optional(), article: label.optional(), plural: label.optional() }),
  z.strictObject({ locale: z.literal('zh-CN'), pinyin: label, measureWord: label.optional() }),
])

export const itemSchema = z.object({
  id, locale: localeSchema, type: moduleSchema, text: label, translation: label,
  pronunciation: label.optional(), tags: z.array(label).optional(), level: z.enum(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']),
  speechText: label.optional(), speaker: label.optional(),
  image: z.object({ path, alt: label }).optional(), details: details.optional(),
  note: label.optional(), examples: z.array(id).optional(),
}).superRefine((item, ctx) => {
  if (item.details && item.details.locale !== item.locale) {
    ctx.addIssue({ code: 'custom', path: ['details'], message: '언어 정보와 항목 로케일이 다릅니다.' })
  }
  if (item.type === 'dialogues' && !item.speaker) {
    ctx.addIssue({ code: 'custom', path: ['speaker'], message: '회화 발화에는 화자가 필요합니다.' })
  }
})

export const collectionSchema = z.object({
  schemaVersion: z.literal(1), id, title: label, intro: label.optional(), points: z.array(label).optional(),
  items: z.array(itemSchema).min(1),
})

export type Locale = z.infer<typeof localeSchema>
export type ModuleType = z.infer<typeof moduleSchema>
export type LessonItem = z.infer<typeof itemSchema>
export type Collection = z.infer<typeof collectionSchema>
export type Catalog = z.infer<typeof catalogSchema>
export type Language = Catalog['languages'][number]
export type LanguageConfig = z.infer<typeof configSchema>
export type ModuleConfig = LanguageConfig['modules'][number]
