import type { Locale } from '../../types/content.ts'
import { localeSchema } from '../../types/content.ts'
import { readLocal, writeLocal } from './local.ts'

/** The learner's active course and daily listening goal. */
export type Prefs = { language?: Locale; dailyGoal: number }
export const GOALS = [10, 20, 40, 80] as const
const fallback: Prefs = { dailyGoal: 20 }

export function parsePrefs(saved: unknown): Prefs {
  const value = (saved && typeof saved === 'object' ? saved : {}) as Partial<Prefs>
  const language = localeSchema.safeParse(value.language)
  return {
    language: language.success ? language.data : undefined,
    dailyGoal: GOALS.includes(value.dailyGoal as (typeof GOALS)[number]) ? value.dailyGoal as number : fallback.dailyGoal,
  }
}

let current: Prefs = typeof localStorage === 'undefined' ? fallback : parsePrefs(readLocal('prefs'))
const listeners = new Set<() => void>()
export const prefsStore = {
  get: () => current,
  subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } },
  set(change: Partial<Prefs>) {
    current = { ...current, ...change }
    writeLocal('prefs', current)
    for (const listener of listeners) listener()
  },
}
