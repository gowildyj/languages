import { CircleAlert, Pause, Play, Volume2 } from 'lucide-react'
import { audio } from '../../core/audio/browser.ts'
import { isActive } from '../../core/audio/engine.ts'
import type { Track } from '../../core/audio/engine.ts'
import { settingsStore } from '../../core/storage/settings.ts'
import { usePlayback } from '../../hooks/stores.ts'
import { cx } from '../ui/cx.ts'

export const playTrack = (track: Track) => audio.playItem(track, settingsStore.get())

/** Per-track playback state, reduced to what an icon may show. */
export function useTrackState(id: string) {
  const state = usePlayback()
  // While play-all reads an example, that example line is the one "playing", not its word.
  const current = state.part === 'example' && state.track ? `${state.track.id}~ex${state.example}` : state.track?.id
  if (current !== id) return 'idle'
  if (state.phase === 'error') return 'error'
  if (state.phase === 'paused') return 'paused'
  return isActive(state.phase) ? 'active' : 'idle'
}

/**
 * The shared speaker control. Playback state is shown only through the icon and its colour —
 * never text, counters or progress — as required for list rows.
 */
export function AudioButton({ track, size = 'md', className }: { track: Track; size?: 'sm' | 'md' | 'lg' | 'xl'; className?: string }) {
  const state = useTrackState(track.id)
  const Icon = state === 'active' ? Pause : state === 'paused' ? Play : state === 'error' ? CircleAlert : Volume2
  const label = state === 'active' ? '일시정지' : state === 'paused' ? '이어 듣기' : state === 'error' ? '다시 듣기' : '듣기'
  const dims = { sm: 'size-10', md: 'size-11', lg: 'size-14', xl: 'size-20' }[size]
  const icon = { sm: 18, md: 20, lg: 26, xl: 34 }[size]
  return <button type="button" onClick={() => playTrack(track)} aria-label={`${track.text} ${label}`}
    className={cx('grid shrink-0 place-items-center rounded-full transition-colors', dims,
      state === 'active' ? 'bg-primary text-on-color' :
        state === 'error' ? 'bg-danger-soft text-danger' : 'bg-primary-soft text-primary hover:bg-primary hover:text-on-color',
      className)}>
    <Icon size={icon} strokeWidth={2.2} fill={state === 'active' || state === 'paused' ? 'currentColor' : 'none'} />
  </button>
}
