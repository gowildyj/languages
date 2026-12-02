import { localeSchema } from '../../types/content.ts'
import type { Locale } from '../../types/content.ts'
import { readLocal, writeLocal } from './local.ts'

/** Active course, daily goal and per-language preferred device voice (voiceURI). */
export type Prefs = { language?: Locale; dailyGoal: number; voices: Record<string, string> }
export const GOALS = [10, 20, 40, 80] as const
const fallback: Prefs = { dailyGoal: 20, voices: {} }

export function parsePrefs(saved: unknown): Prefs {
  const value = (saved && typeof saved === 'object' ? saved : {}) as Partial<Prefs>
  const language = localeSchema.safeParse(value.language)
  const voices = value.voices && typeof value.voices === 'object'
    ? Object.fromEntries(Object.entries(value.voices).filter(([key, uri]) => localeSchema.safeParse(key).success && typeof uri === 'string'))
    : {}
  return {
    language: language.success ? language.data : undefined,
    dailyGoal: (GOALS as readonly number[]).includes(value.dailyGoal as number) ? value.dailyGoal as number : fallback.dailyGoal,
    voices,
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
