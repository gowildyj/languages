import { progress, sanitize } from '../progress/store.ts'
import type { LearningRecords } from '../progress/store.ts'
import { readLocal, writeLocal } from '../storage/local.ts'
import { SyncError, createGistClient } from './gist.ts'
import { mergeRecords, sameRecords } from './merge.ts'

export type SyncConfig = { token: string; gistId: string }
export type SyncState = {
  configured: boolean
  status: 'off' | 'idle' | 'syncing' | 'ok' | 'error'
  lastSync?: number
  error?: string
}

type Payload = { app: 'languages'; kind: 'progress'; schemaVersion: 1; updatedAt: string; learning: LearningRecords }

function loadConfig(): SyncConfig | undefined {
  if (typeof localStorage === 'undefined') return undefined
  const saved = readLocal('sync') as Partial<SyncConfig> | undefined
  return saved?.token && saved.gistId ? { token: saved.token, gistId: saved.gistId } : undefined
}

let config = loadConfig()
let state: SyncState = { configured: Boolean(config), status: config ? 'idle' : 'off', lastSync: readLocal('sync-last') as number | undefined }
const listeners = new Set<() => void>()
const set = (change: Partial<SyncState>) => { state = { ...state, ...change }; for (const listener of listeners) listener() }

const encode = (learning: LearningRecords) => JSON.stringify({ app: 'languages', kind: 'progress', schemaVersion: 1, updatedAt: new Date().toISOString(), learning } satisfies Payload, null, 1)
function decode(text: string | undefined): LearningRecords | undefined {
  if (!text) return undefined
  try {
    const data = JSON.parse(text) as Partial<Payload>
    return data.app === 'languages' && data.learning ? sanitize(data.learning as unknown as Record<string, unknown>) : undefined
  } catch { return undefined }
}

let running: Promise<void> | undefined
let again = false

/** Pull the remote records, merge with this device, store the result here and upload it if it changed. */
async function run() {
  if (!config) return
  const client = createGistClient(config.token)
  set({ status: 'syncing', error: undefined })
  try {
    await progress.whenReady()
    const remote = decode(await client.read(config.gistId))
    const local = progress.records()
    const merged = remote ? mergeRecords(local, remote) : local
    if (!sameRecords(merged, local)) await progress.replace(merged)
    if (!remote || !sameRecords(merged, remote)) await client.write(config.gistId, encode(merged))
    const now = Date.now()
    writeLocal('sync-last', now)
    set({ status: 'ok', lastSync: now })
  } catch (error) {
    set({ status: 'error', error: error instanceof SyncError ? error.message : '동기화하지 못했어요.' })
  }
}

export const sync = {
  get: () => state,
  subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } },
  /** Runs a sync; calls made while one is running are coalesced into one follow-up run. */
  now(): Promise<void> {
    if (running) { again = true; return running }
    running = run().finally(() => {
      running = undefined
      if (again) { again = false; void sync.now() }
    })
    return running
  },
  /** Saves the token on this device, finds (or creates) the learner's sync gist, then syncs. */
  async connect(token: string) {
    const trimmed = token.trim()
    if (!trimmed) throw new SyncError('토큰을 입력해 주세요.')
    set({ status: 'syncing', error: undefined })
    try {
      const client = createGistClient(trimmed)
      await progress.whenReady()
      const gistId = await client.find() ?? await client.create(encode(progress.records()))
      config = { token: trimmed, gistId }
      writeLocal('sync', config)
      set({ configured: true })
      await sync.now()
    } catch (error) {
      set({ status: config ? 'error' : 'off', error: error instanceof SyncError ? error.message : '연결하지 못했어요.' })
      throw error
    }
  },
  /** Forgets the token on this device only; the gist and other devices are untouched. */
  disconnect() {
    config = undefined
    writeLocal('sync', null)
    set({ configured: false, status: 'off', error: undefined })
  },
}

const MIN_GAP = 60 * 1000
const AFTER_CHANGE = 20 * 1000

/** Syncs on start, when the app returns to the foreground, and shortly after learning changes. */
export function startSync() {
  if (typeof window === 'undefined') return
  let timer: ReturnType<typeof setTimeout> | undefined
  const soon = (delay: number) => {
    if (!config) return
    clearTimeout(timer)
    timer = setTimeout(() => void sync.now(), delay)
  }
  soon(1500)
  progress.onChange(() => soon(AFTER_CHANGE))
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && config && (!state.lastSync || Date.now() - state.lastSync > MIN_GAP)) soon(300)
    // Leaving the app: push pending changes right away.
    if (document.visibilityState === 'hidden' && timer) { clearTimeout(timer); timer = undefined; void sync.now() }
  })
  window.addEventListener('online', () => soon(500))
}
