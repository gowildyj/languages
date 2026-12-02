import { useSyncExternalStore } from 'react'
import { audio } from '../core/audio/browser.ts'
import { settingsStore } from '../core/storage/settings.ts'
import { progress } from '../core/progress/store.ts'
import { viewStore } from '../core/storage/view.ts'
import { prefsStore } from '../core/storage/prefs.ts'

export const usePlayback = () => useSyncExternalStore(audio.subscribe, audio.snapshot)
export const useSettings = () => useSyncExternalStore(settingsStore.subscribe, settingsStore.get)
export const useProgress = () => useSyncExternalStore(progress.subscribe, progress.get)
export const useView = () => useSyncExternalStore(viewStore.subscribe, viewStore.get)
export const usePrefs = () => useSyncExternalStore(prefsStore.subscribe, prefsStore.get)
