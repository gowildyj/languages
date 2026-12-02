import { defaultSettings } from '../audio/engine.ts'
import type { Settings } from '../audio/engine.ts'
import { audio } from '../audio/browser.ts'
import { readLocal, writeLocal } from './local.ts'

export const RATES = [0.5, 0.75, 1, 1.25, 1.5] as const
export const REPEATS = [1, 3, 5, 10, 20, Infinity] as const

export function parseSettings(saved: unknown): Settings {
  if (!saved || typeof saved !== 'object') return defaultSettings
  const { rate, repeats, gap, loop } = saved as Partial<Settings>
  return {
    rate: typeof rate === 'number' && rate >= 0.5 && rate <= 2 ? rate : defaultSettings.rate,
    repeats: repeats === 0 ? Infinity : typeof repeats === 'number' && [1, 3, 5, 10, 20].includes(repeats) ? repeats : 1,
    gap: typeof gap === 'number' && gap >= 0 && gap <= 10 ? Math.round(gap) : defaultSettings.gap,
    loop: loop === true,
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
