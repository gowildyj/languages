import { Pause, Play } from 'lucide-react'
import { useEffect } from 'react'
import { showQueue } from '../../core/audio/follow.ts'
import { audio } from '../../core/audio/browser.ts'
import { isActive } from '../../core/audio/engine.ts'
import type { Track } from '../../core/audio/engine.ts'
import { settingsStore } from '../../core/storage/settings.ts'
import { usePlayback } from '../../hooks/stores.ts'
import { cx } from '../ui/cx.ts'

export function useQueueState(queueId: string) {
  const state = usePlayback()
  if (state.mode !== 'queue' || state.queueId !== queueId) return 'idle'
  if (state.phase === 'paused') return 'paused'
  return isActive(state.phase) ? 'active' : 'idle'
}

/** Starts, pauses or resumes "play all" for one list. `variant="mod"` uses the surrounding module colour. */
export function PlayAllButton({ tracks, queueId, onStart, variant = 'mod', label = '전체 듣기', className, ordered = false }: {
  tracks: Track[]
  queueId: string
  onStart?: () => void
  variant?: 'mod' | 'primary' | 'link'
  label?: string
  className?: string
  /** Keep this list's order even when shuffle is on (dialogues). */
  ordered?: boolean
}) {
  const state = useQueueState(queueId)
  // While this list is on screen, play-all keeps its current item in view (see follow.ts).
  useEffect(() => showQueue(queueId), [queueId])
  const start = () => {
    if (state === 'active') return audio.pause()
    if (state === 'paused') return audio.resume()
    audio.playQueue(tracks, settingsStore.get(), queueId, 0, { ordered })
    onStart?.()
  }
  const Icon = state === 'active' ? Pause : Play
  const text = state === 'active' ? '일시정지' : state === 'paused' ? '이어 듣기' : label
  if (variant === 'link') return <button type="button" onClick={start} disabled={!tracks.length}
    className={cx('inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-bold text-mod-ink hover:bg-mod-soft disabled:opacity-40', className)}>
    <Icon size={15} fill="currentColor" strokeWidth={0} />{text}
  </button>
  return <button type="button" onClick={start} disabled={!tracks.length} className={cx('btn', variant === 'mod' ? 'btn-mod' : 'btn-primary', className)}>
    <Icon size={18} fill="currentColor" strokeWidth={0} />{text}
  </button>
}
