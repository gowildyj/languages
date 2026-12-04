import type { LearningRecords, Mark, Recent } from '../progress/store.ts'
import { mergeSrs } from '../progress/srs.ts'
import { mergeStudied } from '../progress/studied.ts'

const newer = (a?: Recent, b?: Recent) => (!a ? b : !b ? a : (b.at > a.at ? b : a))

/**
 * Merges learning records from two devices without losing work on either:
 * - heard: union; daily activity: the larger value per day; items studied per day: union
 * - favourites and marks: per item, the side that changed it most recently wins (so removing
 *   a favourite on one device is not undone by the other); unstamped (older data) → union
 * - last lesson / last listening: the more recent one
 * The result is deterministic, so syncing again changes nothing.
 */
export function mergeRecords(a: LearningRecords, b: LearningRecords): LearningRecords {
  const stamp = (records: LearningRecords, key: string) => records.stamps[key] ?? 0
  const stamps = { ...a.stamps }
  for (const [key, value] of Object.entries(b.stamps)) stamps[key] = Math.max(stamps[key] ?? 0, value)

  const favorites = [...new Set([...a.favorites, ...b.favorites])].filter((id) => {
    const key = `fav:${id}`
    const inA = a.favorites.includes(id)
    const inB = b.favorites.includes(id)
    if (stamp(a, key) === stamp(b, key)) return inA || inB
    return stamp(a, key) > stamp(b, key) ? inA : inB
  }).sort()

  const marks: Record<string, Mark> = {}
  for (const id of new Set([...Object.keys(a.marks), ...Object.keys(b.marks)])) {
    const key = `mark:${id}`
    const winner = stamp(b, key) > stamp(a, key) ? b.marks[id] ?? a.marks[id] : a.marks[id] ?? b.marks[id]
    if (winner) marks[id] = winner
  }

  const days = { ...a.days }
  for (const [day, count] of Object.entries(b.days)) days[day] = Math.max(days[day] ?? 0, count)

  const quizAnswered = { ...a.quizAnswered }
  for (const [id, at] of Object.entries(b.quizAnswered ?? {})) quizAnswered[id] = Math.max(quizAnswered[id] ?? 0, at)
  return {
    favorites, marks, days, stamps, quizAnswered,
    ...(a.srs || b.srs ? { srs: mergeSrs(a.srs, b.srs) } : {}),
    ...(a.studied || b.studied ? { studied: mergeStudied(a.studied, b.studied) } : {}),
    heard: [...new Set([...a.heard, ...b.heard])].sort(),
    recent: newer(a.recent, b.recent),
    listening: newer(a.listening, b.listening),
  }
}

/** Stable comparison used to skip uploads when nothing changed. */
export const sameRecords = (a: LearningRecords, b: LearningRecords) => JSON.stringify(normalize(a)) === JSON.stringify(normalize(b))
/** Fixed key order and sorted collections, so equal records always serialise identically. */
const normalize = (records: LearningRecords) => ({
  favorites: [...records.favorites].sort(),
  marks: Object.fromEntries(Object.entries(records.marks).sort()),
  heard: [...records.heard].sort(),
  quizAnswered: Object.fromEntries(Object.entries(records.quizAnswered ?? {}).sort()),
  srs: Object.fromEntries(Object.entries(records.srs ?? {}).sort()),
  days: Object.fromEntries(Object.entries(records.days).sort()),
  studied: Object.fromEntries(Object.entries(records.studied ?? {}).sort()),
  stamps: Object.fromEntries(Object.entries(records.stamps).sort()),
  recent: records.recent ? { locale: records.recent.locale, module: records.recent.module, at: records.recent.at } : null,
  listening: records.listening ? { locale: records.listening.locale, module: records.listening.module, at: records.listening.at } : null,
})
