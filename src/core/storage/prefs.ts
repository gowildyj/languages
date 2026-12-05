import { localeSchema } from '../../types/content.ts'
import type { Locale } from '../../types/content.ts'
import { readLocal, writeLocal } from './local.ts'

/** Active course, daily goal and per-language preferred device voice (voiceURI). */
export type Theme = 'vivid' | 'pastel' | 'mono'
export const THEMES: { value: Theme; label: string; description: string }[] = [
  { value: 'vivid', label: '비비드', description: '선명한 색' },
  { value: 'pastel', label: '파스텔', description: '솜사탕 색' },
  { value: 'mono', label: '모노', description: '흑백 위주' },
]
export type Prefs = {
  language?: Locale; dailyGoal: number; voices: Record<string, string>; theme: Theme
  /** Per language, the voice used for lines spoken by a man / a woman (voiceURI). */
  genderVoices: Record<string, { male?: string; female?: string }>
  /** Keep the screen on while play-all runs (Screen Wake Lock), so speech isn't cut off. */
  keepAwake: boolean
}
export const GOALS = [10, 20, 40, 80] as const
const fallback: Prefs = { dailyGoal: 20, voices: {}, genderVoices: {}, theme: 'vivid', keepAwake: true }

export function parsePrefs(saved: unknown): Prefs {
  const value = (saved && typeof saved === 'object' ? saved : {}) as Partial<Prefs>
  const language = localeSchema.safeParse(value.language)
  const voices = value.voices && typeof value.voices === 'object'
    ? Object.fromEntries(Object.entries(value.voices).filter(([key, uri]) => localeSchema.safeParse(key).success && typeof uri === 'string'))
    : {}
  const genderVoices = value.genderVoices && typeof value.genderVoices === 'object'
    ? Object.fromEntries(Object.entries(value.genderVoices).filter(([key, entry]) => localeSchema.safeParse(key).success && entry && typeof entry === 'object')
      .map(([key, entry]) => [key, {
        ...(typeof entry.male === 'string' ? { male: entry.male } : {}), ...(typeof entry.female === 'string' ? { female: entry.female } : {}),
      }]))
    : {}
  return {
    theme: THEMES.some((entry) => entry.value === value.theme) ? value.theme as Theme : 'vivid',
    genderVoices,
    keepAwake: typeof value.keepAwake === 'boolean' ? value.keepAwake : fallback.keepAwake,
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
