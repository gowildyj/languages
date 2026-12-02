import { readLocal, writeLocal } from './local.ts'

/** Per-viewer display preferences (original / translation / pronunciation visibility). */
export type View = { original: boolean; translation: boolean; pronunciation: boolean; cards: boolean }
const fallback: View = { original: true, translation: true, pronunciation: true, cards: false }

function load(): View {
  const saved = typeof localStorage === 'undefined' ? undefined : readLocal('view') as Partial<View> | undefined
  return { ...fallback, ...(saved && typeof saved === 'object' ? saved : {}) }
}

let current = load()
const listeners = new Set<() => void>()
export const viewStore = {
  get: () => current,
  subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } },
  toggle(key: keyof View) {
    current = { ...current, [key]: !current[key] }
    writeLocal('view', current)
    for (const listener of listeners) listener()
  },
}
