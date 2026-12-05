import { audio } from './browser.ts'
import { prefsStore } from '../storage/prefs.ts'

/**
 * Browser speech (Web Speech API) stops when the screen turns off or the page goes to the
 * background — on iPhone always, on Android as soon as timers are throttled. Two mitigations:
 *
 * 1. While play-all runs, ask for a Screen Wake Lock so the screen doesn't dim and lock by
 *    itself (setting: 재생 > 화면 켜두기). Pressing the power button still stops speech.
 * 2. When the page comes back and the current utterance was cut off (stuck, or an error raised
 *    while hidden), say it again from where the queue was.
 */
type Sentinel = { released: boolean; release: () => Promise<void>; addEventListener: (type: 'release', listener: () => void) => void }
type WakeLockApi = { request: (type: 'screen') => Promise<Sentinel> }

const wakeLock = typeof navigator !== 'undefined' ? (navigator as Navigator & { wakeLock?: WakeLockApi }).wakeLock : undefined
let sentinel: Sentinel | undefined
let requesting = false

export const wakeLockSupported = Boolean(wakeLock)

const wanted = () => {
  const { mode, phase } = audio.snapshot()
  return prefsStore.get().keepAwake && mode === 'queue' && (phase === 'loading' || phase === 'playing' || phase === 'waiting')
}

async function sync() {
  if (!wakeLock) return
  if (wanted() && document.visibilityState === 'visible') {
    if ((sentinel && !sentinel.released) || requesting) return
    requesting = true
    try {
      sentinel = await wakeLock.request('screen')
      sentinel.addEventListener('release', () => { sentinel = undefined })
      if (!wanted()) void release()
    } catch { /* Denied (low battery, not visible, unsupported in this mode): speech simply may stop. */ }
    finally { requesting = false }
  } else void release()
}

async function release() {
  const current = sentinel
  sentinel = undefined
  try { await current?.release() } catch { /* Already released. */ }
}

let hiddenAt: number | undefined
let cutOff = false

if (typeof document !== 'undefined') {
  audio.subscribe(() => {
    void sync()
    // An error while the page was hidden is the system stopping speech, not a real failure.
    if (document.visibilityState === 'hidden' && audio.snapshot().phase === 'error') cutOff = true
  })
  prefsStore.subscribe(() => void sync())
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); return }
    void sync()
    const { mode, phase } = audio.snapshot()
    const wasAway = hiddenAt !== undefined
    hiddenAt = undefined
    if (!wasAway || mode !== 'queue') { cutOff = false; return }
    const stuck = (phase === 'playing' || phase === 'loading') && !window.speechSynthesis?.speaking && !window.speechSynthesis?.pending
    if ((phase === 'error' && cutOff) || stuck) audio.restart()
    cutOff = false
  })
}
