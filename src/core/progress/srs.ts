/**
 * Spaced repetition (a simple Leitner-style schedule).
 *
 * An item enters review when it is marked unknown (몰라요, or a wrong quiz answer): level 0,
 * due today. Each correct answer *while due* moves it up a level and pushes the next review
 * further out; a wrong answer sends it back to level 0. Answers before the item is due don't
 * change its level, so cramming the same day doesn't count twice.
 *
 * Reaching level 2 means "answered correctly on two separate reviews" → it becomes 알아요.
 * A typed answer can't be guessed, so it counts as two levels at once.
 *
 * Items not marked yet (새 항목) work the same way from a correct quiz answer: a typed answer makes
 * them 알아요 at once, a multiple-choice answer starts a quiet schedule (level 1) and a second correct
 * answer on another day makes them 알아요. Unmarked items never appear in today's review.
 */
export type SrsEntry = { level: number; due: number; at: number }

export const DAY = 24 * 60 * 60 * 1000
/** Days until the next review for each level (level 0 = today). */
export const INTERVAL_DAYS = [0, 1, 3, 7, 14, 30, 60, 120] as const
export const KNOWN_LEVEL = 2

export const startOfDay = (time: number) => { const date = new Date(time); date.setHours(0, 0, 0, 0); return date.getTime() }
export const schedule = (level: number, now: number) => startOfDay(now) + INTERVAL_DAYS[Math.min(level, INTERVAL_DAYS.length - 1)] * DAY
export const isDue = (entry: SrsEntry | undefined, now = Date.now()) => Boolean(entry && entry.due <= now)

/** Result of one answer: the new entry (undefined = untouched / not in review) and whether it just became known. */
export function answer(entry: SrsEntry | undefined, correct: boolean, weight: 1 | 2, now = Date.now()): { entry?: SrsEntry; known: boolean } {
  if (!correct) return { entry: { level: 0, due: startOfDay(now), at: now }, known: false }
  if (!entry || !isDue(entry, now)) return { entry, known: false }
  const level = entry.level + weight
  return { entry: { level, due: schedule(level, now), at: now }, known: entry.level < KNOWN_LEVEL && level >= KNOWN_LEVEL }
}

/**
 * A correct quiz answer for an item with the given mark. Returns the new entry (the same object
 * when nothing changes) and whether the item should now be 알아요.
 */
export function quizAnswer(entry: SrsEntry | undefined, mark: 'new' | 'review' | 'known' | undefined, weight: 1 | 2, now = Date.now()): { entry?: SrsEntry; known: boolean } {
  const fresh = mark !== 'review' && mark !== 'known'
  if (fresh && weight === 2) return { entry: onMark(undefined, 'known', now), known: true }
  if (fresh && !entry) return { entry: { level: 1, due: schedule(1, now), at: now }, known: false }
  // Items marked unknown before SRS existed have no schedule yet: they are due today.
  const result = answer(entry ?? (mark === 'review' ? { level: 0, due: 0, at: 0 } : undefined), true, weight, now)
  if (!result.entry || result.entry.at !== now) return { entry, known: false }
  return { entry: result.entry, known: result.known && mark !== 'known' }
}

/** Explicit marks from cards: 몰라요 restarts, 알아요 counts as a correct review (or enters at the known level). */
export function onMark(entry: SrsEntry | undefined, mark: 'new' | 'review' | 'known', now = Date.now()): SrsEntry | undefined {
  if (mark === 'new') return undefined
  if (mark === 'review') return { level: 0, due: startOfDay(now), at: now }
  if (!entry) return { level: KNOWN_LEVEL, due: schedule(KNOWN_LEVEL, now), at: now }
  if (!isDue(entry, now)) return entry
  const level = Math.max(entry.level + 1, KNOWN_LEVEL)
  return { level, due: schedule(level, now), at: now }
}

export function sanitizeSrs(value: unknown): Record<string, SrsEntry> | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined
  const valid = (entry: unknown): entry is SrsEntry => {
    const candidate = entry as Partial<SrsEntry> | null
    return Boolean(candidate) && [candidate!.level, candidate!.due, candidate!.at].every((part) => typeof part === 'number' && Number.isFinite(part)) && candidate!.level! >= 0
  }
  return Object.fromEntries(Object.entries(value).filter(([, entry]) => valid(entry))) as Record<string, SrsEntry>
}

/** Per item, the most recently changed entry wins (for sync and ID migrations). */
export function mergeSrs(a: Record<string, SrsEntry> | undefined, b: Record<string, SrsEntry> | undefined) {
  if (!a && !b) return undefined
  const merged: Record<string, SrsEntry> = { ...a }
  for (const [id, entry] of Object.entries(b ?? {})) if (!merged[id] || entry.at > merged[id].at) merged[id] = entry
  return merged
}
