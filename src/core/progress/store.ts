import { readRecord, writeRecord } from '../storage/idb.ts'
import { canonicalHskId, migrateHskRecords } from './hsk-migration.ts'
import { mergeSrs, onMark, quizAnswer, sanitizeSrs } from './srs.ts'
import type { SrsEntry } from './srs.ts'
import { isLetterId, mergeStudied, sanitizeStudied } from './studied.ts'
export { isLetterId }
import type { Locale, ModuleType } from '../../types/content.ts'

export type Recent = { locale: Locale; module: ModuleType; at: number }
export type Mark = 'new' | 'review' | 'known'
export type Progress = {
  ready: boolean
  favorites: string[]
  marks: Record<string, Mark>
  /** IDs of items studied at least once (heard to the end, flipped/rated on a card, or answered in a quiz). */
  heard: string[]
  /** Last submitted quiz answer per item, independent of listening and correctness. */
  quizAnswered?: Record<string, number>
  /**
   * Activity per local day: any value > 0 marks a study day. `YYYY-MM-DD` counts every language;
   * `<lang>:YYYY-MM-DD` (lang = item ID prefix, e.g. `zh`) counts one language, for its streak and week dots.
   */
  days: Record<string, number>
  /** Distinct items (letters excluded) studied per day, for the daily goal. Only recent days are kept. */
  studied?: Record<string, string[]>
  recent?: Recent
  listening?: Recent
  /**
   * When each favourite / mark last changed (`fav:<id>`, `mark:<id>` → epoch ms), so that
   * syncing devices can tell an un-favourite from a favourite the other device never had.
   */
  stamps: Record<string, number>
  /** Spaced-repetition schedule per item (see srs.ts). */
  srs?: Record<string, SrsEntry>
}
export type LearningRecords = Omit<Progress, 'ready'>

const empty: Progress = { ready: false, favorites: [], marks: {}, heard: [], days: {}, stamps: {} }
let state: Progress = empty
const listeners = new Set<() => void>()
const changeListeners = new Set<() => void>()
const emit = () => { for (const listener of listeners) listener() }
/** Notifies sync that something worth uploading changed (not on hydrate or replace). */
const changed = () => { for (const listener of changeListeners) listener() }
const set = (change: Partial<Progress>) => { state = { ...state, ...change }; emit() }

export const dayKey = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

const validRecent = (value: unknown): Recent | undefined => {
  const recent = value as Partial<Recent & { lesson: string }> | undefined
  if (!recent?.locale) return undefined
  const module = recent.module ?? recent.lesson
  return module ? { locale: recent.locale, module: module as ModuleType, at: recent.at ?? 0 } : undefined
}
const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)

/** Normalises stored or imported records, dropping anything malformed. */
export function sanitize(input: Partial<Record<keyof LearningRecords, unknown>>): LearningRecords {
  const strings = (value: unknown) => Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string') : []
  const marks = isRecord(input.marks) ? Object.fromEntries(Object.entries(input.marks).filter(([, value]) => value === 'new' || value === 'review' || value === 'known')) as Record<string, Mark> : {}
  const days = isRecord(input.days) ? Object.fromEntries(Object.entries(input.days).filter(([key, value]) => /^([a-z]{2,3}:)?\d{4}-\d{2}-\d{2}$/.test(key) && typeof value === 'number' && value >= 0)) as Record<string, number> : {}
  const stamps = isRecord(input.stamps) ? Object.fromEntries(Object.entries(input.stamps).filter(([key, value]) => /^(fav|mark):/.test(key) && typeof value === 'number' && value > 0)) as Record<string, number> : {}
  const quizAnswered = isRecord(input.quizAnswered) ? Object.fromEntries(Object.entries(input.quizAnswered).filter(([, value]) => typeof value === 'number' && Number.isFinite(value) && value > 0)) as Record<string, number> : undefined
  const migrated = migrateHskRecords({ quizAnswered, favorites: strings(input.favorites), heard: strings(input.heard), marks, days, stamps, recent: validRecent(input.recent), listening: validRecent(input.listening) })
  // SRS entries follow the same HSK ID migration; when two old IDs map to one, the newest wins.
  const studied = sanitizeStudied(input.studied)
  const srsInput = sanitizeSrs(input.srs)
  const srs = srsInput && Object.entries(srsInput).reduce<Record<string, SrsEntry>>((all, [id, entry]) => mergeSrs(all, { [canonicalHskId(id)]: entry })!, {})
  return { ...migrated, ...(srs ? { srs } : {}), ...(studied ? { studied } : {}) }
}


const KEYS = ['favorites', 'marks', 'heard', 'quizAnswered', 'days', 'studied', 'stamps', 'srs', 'recent', 'listening'] as const

let hydrating: Promise<void> | undefined
function hydrate() {
  hydrating ??= Promise.all(KEYS.map((key) => readRecord<unknown>(key, undefined))).then((values) => {
    const stored = sanitize(Object.fromEntries(KEYS.map((key, index) => [key, values[index]])))
    // Merge with anything recorded before hydration finished.
    set({
      ...stored, ready: true,
      heard: [...new Set([...stored.heard, ...state.heard])],
      days: Object.fromEntries([...new Set([...Object.keys(stored.days), ...Object.keys(state.days)])].map((key) => [key, Math.max(stored.days[key] ?? 0, state.days[key] ?? 0)])),
      studied: mergeStudied(stored.studied, state.studied),
      stamps: { ...stored.stamps, ...state.stamps },
      srs: mergeSrs(stored.srs, state.srs),
      recent: state.recent ?? stored.recent,
      listening: state.listening ?? stored.listening,
    })
  })
  return hydrating
}

function withSrs(id: string, entry: SrsEntry | undefined) {
  const srs = { ...state.srs }
  if (entry) srs[id] = entry
  else delete srs[id]
  return srs
}

let flush: ReturnType<typeof setTimeout> | undefined
function persistActivity() {
  clearTimeout(flush)
  flush = setTimeout(() => {
    if (!state.ready) return persistActivity()
    void writeRecord('heard', state.heard)
    void writeRecord('days', state.days)
    void writeRecord('studied', state.studied)
  }, 800)
}

/** Records that an item was studied today: learned once and for all, and counted toward today's goal. */
function study(id: string) {
  const today = dayKey()
  const todays = state.studied?.[today] ?? []
  const counted = isLetterId(id) || todays.includes(id) ? todays : [...todays, id]
  const lang = languageOf(id)
  const langDay = `${lang}:${today}`
  if (state.heard.includes(id) && counted === todays && state.days[today] && state.days[langDay]) return
  set({
    heard: state.heard.includes(id) ? state.heard : [...state.heard, id],
    studied: counted === todays ? state.studied : { ...state.studied, [today]: counted },
    days: {
      ...state.days,
      [today]: Math.max(state.days[today] ?? 0, counted.length, 1),
      [langDay]: Math.max(state.days[langDay] ?? 0, counted.filter((entry) => languageOf(entry) === lang).length, 1),
    },
  })
  persistActivity()
  changed()
}

export const progress = {
  get: () => state,
  subscribe: (listener: () => void) => {
    listeners.add(listener)
    void hydrate()
    return () => { listeners.delete(listener) }
  },
  toggleFavorite(id: string) {
    if (!state.ready) return
    const favorites = state.favorites.includes(id) ? state.favorites.filter((value) => value !== id) : [...state.favorites, id]
    const stamps = { ...state.stamps, [`fav:${id}`]: Date.now() }
    set({ favorites, stamps })
    void writeRecord('favorites', favorites)
    void writeRecord('stamps', stamps)
    changed()
  },
  mark(id: string, value: Mark) {
    if (!state.ready) return
    const marks = { ...state.marks, [id]: value }
    const stamps = { ...state.stamps, [`mark:${id}`]: Date.now() }
    const srs = withSrs(id, onMark(state.srs?.[id], value))
    set({ marks, stamps, srs })
    if (value !== 'new') study(id)
    void writeRecord('marks', marks)
    void writeRecord('stamps', stamps)
    void writeRecord('srs', srs)
    changed()
  },
  /**
   * A correct quiz answer (see quizAnswer in srs.ts): moves a due item up the schedule; typed
   * answers count double. Returns true when the item just became 알아요.
   */
  quizCorrect(id: string, weight: 1 | 2): boolean {
    if (!state.ready) return false
    const current = state.srs?.[id]
    const result = quizAnswer(current, state.marks[id], weight)
    if (result.entry === current) return false
    const srs = withSrs(id, result.entry)
    const marks = result.known ? { ...state.marks, [id]: 'known' as Mark } : state.marks
    const stamps = result.known ? { ...state.stamps, [`mark:${id}`]: Date.now() } : state.stamps
    set({ srs, marks, stamps })
    void writeRecord('srs', srs)
    if (result.known) { void writeRecord('marks', marks); void writeRecord('stamps', stamps) }
    changed()
    return result.known
  },
  visit(locale: Locale, module: ModuleType) {
    if (state.recent?.locale === locale && state.recent.module === module) return
    const recent = { locale, module, at: Date.now() }
    set({ recent })
    void writeRecord('recent', recent)
    changed()
  },
  listened(locale: Locale, module: ModuleType) {
    const listening = { locale, module, at: Date.now() }
    set({ listening })
    void writeRecord('listening', listening)
    changed()
  },
  /** An item was heard to the end, flipped on a card, etc. (see study()). */
  recordStudy: study,
  recordQuiz(id: string) {
    if (!state.ready) return
    const quizAnswered = { ...state.quizAnswered, [id]: Date.now() }
    set({ quizAnswered })
    void writeRecord('quizAnswered', quizAnswered)
    study(id)
  },
  onChange(listener: () => void) {
    changeListeners.add(listener)
    return () => { changeListeners.delete(listener) }
  },
  whenReady: () => hydrate(),
  async replace(records: LearningRecords) {
    await hydrate()
    for (const key of KEYS) await writeRecord(key, records[key])
    set({ ...records, quizAnswered: records.quizAnswered, ready: true })
  },
  records: (): LearningRecords => {
    const { favorites, marks, heard, quizAnswered, days, studied, stamps, srs, recent, listening } = state
    return { favorites, marks, heard, quizAnswered, days, studied, stamps, srs, recent, listening }
  },
}

/** The language part of an item ID (`zh-vocabulary-food-1` → `zh`), shared with the locale (`zh-CN`). */
export const languageOf = (idOrLocale: string) => idOrLocale.split('-')[0]

/** Items (letters excluded) of one language studied on a day. */
export const studiedIn = (studied: Progress['studied'], lang: string, day = dayKey()) =>
  (studied?.[day] ?? []).filter((id) => languageOf(id) === lang)

/**
 * Study days of one language (day → activity), for its streak and week dots. Uses the per-language
 * day records, and fills older days (before those were kept) from the items studied that day.
 */
export function languageDays(days: Progress['days'], studied: Progress['studied'], lang: string) {
  const result: Record<string, number> = {}
  for (const [day, ids] of Object.entries(studied ?? {})) {
    const count = ids.filter((id) => languageOf(id) === lang).length
    if (count) result[day] = count
  }
  const prefix = `${lang}:`
  for (const [key, value] of Object.entries(days)) if (key.startsWith(prefix)) result[key.slice(prefix.length)] = Math.max(result[key.slice(prefix.length)] ?? 0, value)
  return result
}

/** Consecutive days with at least one play, ending today (or yesterday if today has none yet). */
export function streak(days: Record<string, number>, now = new Date()) {
  const date = new Date(now)
  if (!days[dayKey(date)]) date.setDate(date.getDate() - 1)
  let count = 0
  while (days[dayKey(date)]) {
    count += 1
    date.setDate(date.getDate() - 1)
  }
  return count
}
