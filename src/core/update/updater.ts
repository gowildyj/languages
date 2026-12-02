export type BuildInfo = { version: string; commit: string; builtAt: string }
export type UpdateState = {
  current: BuildInfo
  status: 'idle' | 'checking' | 'latest' | 'available' | 'error'
  latest?: BuildInfo
  checkedAt?: number
}

/**
 * Detects a newer deploy by fetching version.json (bypassing caches) and comparing it with the
 * version baked into this bundle. Home-screen web apps on iOS keep the old page in memory, so
 * checks run at start, whenever the app comes back to the foreground, and periodically.
 */
export function createUpdater(current: BuildInfo, fetchLatest: () => Promise<BuildInfo>) {
  let state: UpdateState = { current, status: 'idle' }
  let pending: Promise<UpdateState> | undefined
  const listeners = new Set<() => void>()
  const set = (change: Partial<UpdateState>) => { state = { ...state, ...change }; for (const listener of listeners) listener() }

  return {
    get: () => state,
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener) } },
    check(): Promise<UpdateState> {
      pending ??= (async () => {
        set({ status: 'checking' })
        try {
          const latest = await fetchLatest()
          if (!latest?.version) throw new Error('invalid version file')
          set({ latest, checkedAt: Date.now(), status: latest.version === current.version ? 'latest' : 'available' })
        } catch {
          set({ status: 'error', checkedAt: Date.now() })
        } finally {
          pending = undefined
        }
        return state
      })()
      return pending
    },
  }
}

/** Short human label: commit and build date. */
export const versionLabel = (info: BuildInfo) => {
  const date = new Date(info.builtAt)
  const day = Number.isNaN(date.getTime()) ? '' : ` · ${date.getFullYear()}.${date.getMonth() + 1}.${date.getDate()}`
  return `${info.commit}${day}`
}
