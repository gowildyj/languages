import { readLocal, writeLocal } from './local.ts'

/** Per-viewer display preferences. `original`/`translation` false = covered (tap to reveal one). */
export type View = { original: boolean; translation: boolean; pronunciation: boolean; gender: boolean }
const fallback: View = { original: true, translation: true, pronunciation: true, gender: true }

function load(): View {
  const saved = typeof localStorage === 'undefined' ? undefined : readLocal('view') as Partial<View> | undefined
  if (!saved || typeof saved !== 'object') return fallback
  return {
    original: saved.original !== false,
    translation: saved.translation !== false,
    pronunciation: saved.pronunciation !== false,
    gender: saved.gender !== false,
  }
}

let current = load()
/**
 * Bumped whenever the original/translation cover is switched globally. Items revealed or
 * re-covered one by one remember the generation they were changed in, so a global switch
 * always applies to every item regardless of individual taps.
 */
let generation = 0
export const coverGeneration = {
  get: () => generation,
}
const listeners = new Set<() => void>()
export const viewStore = {
  get: () => current,
  subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } },
  set(key: keyof View, value: boolean) {
    if (key === 'original' || key === 'translation') generation += 1
    current = { ...current, [key]: value }
    writeLocal('view', current)
    for (const listener of listeners) listener()
  },
  toggle(key: keyof View) { viewStore.set(key, !current[key]) },
}
