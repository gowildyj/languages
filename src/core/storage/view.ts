import { readLocal, writeLocal } from './local.ts'

/** Per-viewer display preferences. `original`/`translation` false = covered (tap to reveal one). */
export type View = { original: boolean; translation: boolean; pronunciation: boolean }
const fallback: View = { original: true, translation: true, pronunciation: true }

function load(): View {
  const saved = typeof localStorage === 'undefined' ? undefined : readLocal('view') as Partial<View> | undefined
  if (!saved || typeof saved !== 'object') return fallback
  return {
    original: saved.original !== false,
    translation: saved.translation !== false,
    pronunciation: saved.pronunciation !== false,
  }
}

let current = load()
const listeners = new Set<() => void>()
export const viewStore = {
  get: () => current,
  subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } },
  set(key: keyof View, value: boolean) {
    current = { ...current, [key]: value }
    writeLocal('view', current)
    for (const listener of listeners) listener()
  },
  toggle(key: keyof View) { viewStore.set(key, !current[key]) },
}
