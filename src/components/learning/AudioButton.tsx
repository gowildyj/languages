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
  if (state.track?.id !== id) return 'idle'
  if (state.phase === 'error') return 'error'
  if (state.phase === 'paused') return 'paused'
  return isActive(state.phase) ? 'active' : 'idle'
}

/**
 * The shared speaker control. State is expressed only through the icon and its colour —
 * no text, counters or progress — as required for list rows.
 */
export function AudioButton({ track, size = 'md', className }: { track: Track; size?: 'md' | 'lg'; className?: string }) {
  const state = useTrackState(track.id)
  const Icon = state === 'active' ? Pause : state === 'paused' ? Play : state === 'error' ? CircleAlert : Volume2
  const label = state === 'active' ? '일시정지' : state === 'paused' ? '이어 듣기' : state === 'error' ? '다시 듣기' : '듣기'
  return <button type="button" onClick={() => playTrack(track)} aria-label={`${track.text} ${label}`}
    className={cx('grid shrink-0 place-items-center rounded-full transition-colors',
      size === 'lg' ? 'size-14' : 'size-11',
      state === 'active' ? 'bg-accent text-white' :
        state === 'paused' ? 'bg-accent-soft text-accent' :
          state === 'error' ? 'text-danger hover:bg-surface-2' : 'text-ink-3 hover:bg-accent-soft hover:text-accent',
      className)}>
    <Icon size={size === 'lg' ? 24 : 20} strokeWidth={2} fill={state === 'active' || state === 'paused' ? 'currentColor' : 'none'} />
  </button>
}

/**
 * Original text that plays on tap. A div with button semantics keeps the text selectable;
 * a tap that ends a text selection does not trigger playback.
 */
export function PlayableText({ track, lang, className, children }: { track: Track; lang: string; className?: string; children: React.ReactNode }) {
  const state = useTrackState(track.id)
  const play = () => {
    if (window.getSelection()?.toString()) return
    playTrack(track)
  }
  return <div role="button" tabIndex={0} lang={lang} onClick={play} aria-label={`${track.text} 듣기`}
    onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); playTrack(track) } }}
    className={cx('study-text cursor-pointer select-text rounded-md transition-colors', state === 'active' || state === 'paused' ? 'text-accent-ink' : '', className)}>
    {children}
  </div>
}
