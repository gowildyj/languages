import { Pause, Play } from 'lucide-react'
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

export function PlayAllButton({ tracks, queueId, onStart, variant = 'primary', label = '전체 듣기' }: {
  tracks: Track[]
  queueId: string
  onStart?: () => void
  variant?: 'primary' | 'quiet'
  label?: string
}) {
  const state = useQueueState(queueId)
  const start = () => {
    if (state === 'active') return audio.pause()
    if (state === 'paused') return audio.resume()
    audio.playQueue(tracks, settingsStore.get(), queueId)
    onStart?.()
  }
  const Icon = state === 'active' ? Pause : Play
  const text = state === 'active' ? '일시정지' : state === 'paused' ? '이어 듣기' : label
  return <button type="button" onClick={start} disabled={!tracks.length}
    className={cx('inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full font-semibold transition-colors disabled:opacity-40',
      variant === 'primary' ? 'bg-ink pr-5 pl-4 text-[15px] text-bg hover:bg-ink/90' : 'px-3 text-sm text-accent hover:bg-accent-soft')}>
    <Icon size={variant === 'primary' ? 17 : 15} fill="currentColor" strokeWidth={0} />{text}
  </button>
}
