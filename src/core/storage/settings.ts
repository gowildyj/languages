import { defaultSettings } from '../audio/engine.ts'
import type { Meaning, Settings } from '../audio/engine.ts'
import { audio } from '../audio/browser.ts'
import { readLocal, writeLocal } from './local.ts'

export const RATES = [0.5, 0.75, 1, 1.25, 1.5] as const
export const REPEATS = [1, 2, 3, 5, 10, Infinity] as const
export const GAPS = [0, 1, 2, 3, 5, 10] as const

export function parseSettings(saved: unknown): Settings {
  if (!saved || typeof saved !== 'object') return defaultSettings
  const { rate, repeats, gap, loop, shuffle, meaning, examples } = saved as Partial<Settings>
  return {
    rate: typeof rate === 'number' && rate >= 0.5 && rate <= 2 ? rate : defaultSettings.rate,
    repeats: repeats === 0 ? Infinity : typeof repeats === 'number' && (REPEATS as readonly number[]).includes(repeats) ? repeats : 1,
    gap: typeof gap === 'number' && (GAPS as readonly number[]).includes(gap) ? gap : defaultSettings.gap,
    loop: loop === true,
    shuffle: shuffle === true,
    examples: examples === true,
    meaning: (['off', 'before', 'after'] as Meaning[]).includes(meaning as Meaning) ? meaning as Meaning : 'off',
  }
}

let current: Settings = typeof localStorage === 'undefined' ? defaultSettings : parseSettings(readLocal('audio'))
const listeners = new Set<() => void>()

export const settingsStore = {
  get: () => current,
  subscribe: (listener: () => void) => {
    listeners.add(listener)
    return () => { listeners.delete(listener) }
  },
  set(next: Settings) {
    current = next
    writeLocal('audio', { ...next, repeats: Number.isFinite(next.repeats) ? next.repeats : 0 })
    audio.updateSettings(next)
    for (const listener of listeners) listener()
  },
}
