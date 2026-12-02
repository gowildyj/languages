import { readLocal, writeLocal } from '../storage/local.ts'
import { createUpdater } from './updater.ts'
import type { BuildInfo } from './updater.ts'

export const currentBuild: BuildInfo = {
  version: typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev',
  commit: typeof __APP_COMMIT__ === 'string' ? __APP_COMMIT__ : 'dev',
  builtAt: typeof __APP_BUILT_AT__ === 'string' ? __APP_BUILT_AT__ : new Date().toISOString(),
}

export const updater = createUpdater(currentBuild, async () => {
  const response = await fetch(`${import.meta.env.BASE_URL}version.json?t=${Date.now()}`, { cache: 'no-store' })
  if (!response.ok) throw new Error(`version.json ${response.status}`)
  return response.json() as Promise<BuildInfo>
})

/** Reloads into the new version. The query string bypasses a cached index.html; the hash keeps the screen. */
export function applyUpdate() {
  const version = updater.get().latest?.version ?? Date.now().toString()
  location.replace(`${location.pathname}?v=${encodeURIComponent(version)}${location.hash}`)
}

/** True once after the app starts on a different version than last time (shows "updated"). */
export function consumeJustUpdated(): string | undefined {
  const previous = readLocal('build') as string | undefined
  writeLocal('build', currentBuild.version)
  return previous && previous !== currentBuild.version ? previous : undefined
}

const CHECK_EVERY = 30 * 60 * 1000
const MIN_GAP = 60 * 1000

export function startUpdateChecks() {
  if (import.meta.env.DEV) return
  const maybeCheck = () => {
    const { checkedAt, status } = updater.get()
    if (status === 'available' || status === 'checking') return
    if (checkedAt && Date.now() - checkedAt < MIN_GAP) return
    void updater.check()
  }
  setTimeout(maybeCheck, 2000)
  setInterval(maybeCheck, CHECK_EVERY)
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') maybeCheck() })
  window.addEventListener('pageshow', (event) => { if (event.persisted) maybeCheck() })
  window.addEventListener('online', maybeCheck)
}
