import { progress, sanitize } from '../progress/store.ts'
import type { LearningRecords } from '../progress/store.ts'
import { parsePrefs, prefsStore } from './prefs.ts'
import { parseSettings, settingsStore } from './settings.ts'

export const BACKUP_VERSION = 1

export function createBackup() {
  return {
    app: 'languages', schemaVersion: BACKUP_VERSION, exportedAt: new Date().toISOString(),
    settings: { ...settingsStore.get(), repeats: Number.isFinite(settingsStore.get().repeats) ? settingsStore.get().repeats : 0 },
    prefs: prefsStore.get(),
    learning: progress.records(),
  }
}

/** Validates a backup file and restores it. Throws with a user-facing message when the file is not a backup. */
export async function restoreBackup(text: string) {
  let data: unknown
  try { data = JSON.parse(text) } catch (error) { throw new Error('JSON 파일이 아닙니다.', { cause: error }) }
  const backup = data as { app?: unknown; schemaVersion?: unknown; settings?: unknown; prefs?: unknown; learning?: unknown }
  if (!backup || backup.app !== 'languages' || backup.schemaVersion !== BACKUP_VERSION) throw new Error('Languages 백업 파일이 아니거나 지원하지 않는 버전입니다.')
  settingsStore.set(parseSettings(backup.settings))
  prefsStore.set(parsePrefs(backup.prefs))
  await progress.replace(sanitize((backup.learning ?? {}) as Partial<Record<keyof LearningRecords, unknown>>))
}

export async function resetLearning() {
  await progress.replace(sanitize({}))
}
