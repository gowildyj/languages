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
      state === 'active' ? 'bg-primary text-white' :
        state === 'error' ? 'bg-danger-soft text-danger' : 'bg-primary-soft text-primary hover:bg-primary hover:text-white',
      className)}>
    <Icon size={icon} strokeWidth={2.2} fill={state === 'active' || state === 'paused' ? 'currentColor' : 'none'} />
  </button>
}

/**
 * Original text that plays on tap. A div with button semantics keeps the text selectable;
 * a tap that finishes a text selection does not trigger playback.
 */
export function PlayableText({ track, lang, className, children }: { track: Track; lang: string; className?: string; children: React.ReactNode }) {
  const state = useTrackState(track.id)
  const play = () => {
    if (window.getSelection()?.toString()) return
    playTrack(track)
  }
  return <div role="button" tabIndex={0} lang={lang} onClick={play} aria-label={`${track.text} 듣기`}
    onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); playTrack(track) } }}
    className={cx('study-text cursor-pointer select-text rounded-md transition-colors', (state === 'active' || state === 'paused') && 'text-primary', className)}>
    {children}
  </div>
}
