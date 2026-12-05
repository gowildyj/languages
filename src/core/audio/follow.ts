import { audio } from './browser.ts'

/**
 * While "play all" runs, keeps the item being read on screen: when the queue moves to the next
 * item and its card is hidden behind the top bar / mini player or off screen, it is scrolled to
 * the middle. Only for the list whose play-all button is on this page (others keep playing
 * quietly), never for single taps, and not right after the learner scrolled by hand.
 */
const shown = new Map<string, number>()
/** Called by the play-all button of a list while it is on screen. */
export function showQueue(queueId: string) {
  shown.set(queueId, (shown.get(queueId) ?? 0) + 1)
  return () => {
    const count = (shown.get(queueId) ?? 1) - 1
    if (count > 0) shown.set(queueId, count)
    else shown.delete(queueId)
  }
}

const HAND_SCROLL_PAUSE = 4000
let handScrolled = 0
let followed: string | undefined

if (typeof window !== 'undefined') {
  for (const type of ['wheel', 'touchmove'] as const) window.addEventListener(type, () => { handScrolled = Date.now() }, { passive: true })
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) handScrolled = Date.now()
  })

  audio.subscribe(() => {
    const { mode, queueId, track, index, phase } = audio.snapshot()
    const key = mode === 'queue' && track && queueId ? `${queueId}#${index}#${track.id}` : undefined
    if (key === followed) return
    followed = key
    if (!key || phase === 'idle' || !shown.has(queueId!) || Date.now() - handScrolled < HAND_SCROLL_PAUSE) return
    // After React has applied the highlight for the new item.
    requestAnimationFrame(() => {
      const element = document.querySelector<HTMLElement>(`[data-follow="${CSS.escape(track!.id)}"]`)
      if (!element) return
      const rect = element.getBoundingClientRect()
      const top = 80
      const bottom = window.innerHeight - 170 // mini player + bottom navigation on phones
      if (rect.top >= top && rect.bottom <= bottom) return
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      element.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' })
    })
  })
}
