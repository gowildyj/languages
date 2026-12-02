import { readRecord, writeRecord } from '../storage/idb.ts'
import type { Locale, ModuleType } from '../../types/content.ts'

export type Recent = { locale: Locale; module: ModuleType; at: number }
export type Mark = 'new' | 'review' | 'known'
export type Progress = {
  ready: boolean
  favorites: string[]
  marks: Record<string, Mark>
  recent?: Recent
  listening?: Recent
}

let state: Progress = { ready: false, favorites: [], marks: {} }
const listeners = new Set<() => void>()
const emit = () => { for (const listener of listeners) listener() }
const set = (change: Partial<Progress>) => { state = { ...state, ...change }; emit() }

const validRecent = (value: unknown): Recent | undefined => {
  const recent = value as Partial<Recent & { lesson: string }> | undefined
  if (!recent?.locale) return undefined
  const module = recent.module ?? recent.lesson
  return module ? { locale: recent.locale, module: module as ModuleType, at: recent.at ?? 0 } : undefined
}

let hydrating: Promise<void> | undefined
function hydrate() {
  hydrating ??= Promise.all([
    readRecord<unknown>('recent', undefined),
    readRecord<unknown>('listening', undefined),
    readRecord<string[]>('favorites', []),
    readRecord<Record<string, Mark>>('marks', {}),
  ]).then(([recent, listening, favorites, marks]) => {
    set({
      ready: true,
      recent: state.recent ?? validRecent(recent),
      listening: state.listening ?? validRecent(listening),
      favorites: Array.isArray(favorites) ? favorites : [],
      marks: marks && typeof marks === 'object' ? marks : {},
    })
  })
  return hydrating
}

export const progress = {
  get: () => state,
  subscribe: (listener: () => void) => {
    listeners.add(listener)
    void hydrate()
    return () => { listeners.delete(listener) }
  },
  toggleFavorite(id: string) {
    if (!state.ready) return
    const favorites = state.favorites.includes(id) ? state.favorites.filter((value) => value !== id) : [...state.favorites, id]
    set({ favorites })
    void writeRecord('favorites', favorites)
  },
  mark(id: string, value: Mark) {
    if (!state.ready) return
    const marks = { ...state.marks, [id]: value }
    set({ marks })
    void writeRecord('marks', marks)
  },
  visit(locale: Locale, module: ModuleType) {
    if (state.recent?.locale === locale && state.recent.module === module) return
    const recent = { locale, module, at: Date.now() }
    set({ recent })
    void writeRecord('recent', recent)
  },
  listened(locale: Locale, module: ModuleType) {
    if (state.listening?.locale === locale && state.listening.module === module) return
    const listening = { locale, module, at: Date.now() }
    set({ listening })
    void writeRecord('listening', listening)
  },
}
