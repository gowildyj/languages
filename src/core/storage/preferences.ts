import { defaultSettings } from '../audio/engine.ts'
import type { Settings } from '../audio/engine.ts'

export type Recent = { locale: string; lesson: string; at: number }
const version = 1

function get(key: string): unknown {
  try {
    const value = JSON.parse(localStorage.getItem(`languages:${key}`) ?? 'null')
    return value?.version === version ? value.data : undefined
  } catch { return undefined }
}
function set(key: string, data: unknown) {
  try { localStorage.setItem(`languages:${key}`, JSON.stringify({ version, data })) } catch { /* Storage unavailable. */ }
}

export function loadSettings(): Settings {
  const saved = get('audio') as Partial<Settings> | undefined
  if (!saved) return defaultSettings
  const { rate, repeats, gap, loop } = saved
  return {
    rate: typeof rate === 'number' && rate >= 0.5 && rate <= 2 ? rate : defaultSettings.rate,
    repeats: repeats === 0 ? Infinity : typeof repeats === 'number' && [1, 3, 5, 10, 20].includes(repeats) ? repeats : 1,
    gap: typeof gap === 'number' && gap >= 0 && gap <= 10 ? gap : defaultSettings.gap,
    loop: loop === true,
  }
}
export function saveSettings(settings: Settings) {
  set('audio', { ...settings, repeats: Number.isFinite(settings.repeats) ? settings.repeats : 0 })
}

async function history(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest): Promise<unknown> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const open = indexedDB.open('languages', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('learning')
    open.onsuccess = () => resolve(open.result)
    open.onerror = () => reject(open.error)
  })
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction('learning', mode)
      const request = action(transaction.objectStore('learning'))
      transaction.oncomplete = () => resolve(request.result)
      transaction.onabort = () => reject(transaction.error)
    })
  } finally { db.close() }
}

export async function readLearning<T>(key: string, fallback: T): Promise<T> {
  try { return (await history('readonly', (store) => store.get(key)) as T | undefined) ?? fallback }
  catch { return fallback }
}
export async function writeLearning(key: string, value: unknown) {
  try { await history('readwrite', (store) => store.put(value, key)) }
  catch { /* Learning remains available when browser storage is unavailable. */ }
}
