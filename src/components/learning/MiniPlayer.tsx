import { Pause, Play, RotateCcw, SkipBack, SkipForward, X } from 'lucide-react'
import { audio } from '../../core/audio/browser.ts'
import { usePlayback } from '../../hooks/stores.ts'

const control = 'grid size-11 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-surface-2 hover:text-ink'

/** Shown only for a "play all" session (never for individual taps), or to report a playback error. */
export function MiniPlayer({ hideQueue }: { hideQueue: boolean }) {
  const state = usePlayback()
  if (state.phase === 'error') return <div role="alert" className="flex items-center gap-2 rounded-2xl bg-ink py-1.5 pr-1.5 pl-4 text-bg shadow-soft">
    <p className="min-w-0 flex-1 text-[15px] leading-snug">{state.error}</p>
    <button type="button" onClick={audio.retry} className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold"><RotateCcw size={16} />다시 시도</button>
    <button type="button" onClick={audio.stop} aria-label="닫기" className="grid size-11 place-items-center rounded-full"><X size={18} /></button>
  </div>
  if (hideQueue || state.mode !== 'queue' || !state.track || state.phase === 'idle') return null
  const playing = state.phase !== 'paused'
  return <section aria-label="전체 듣기" className="flex items-center gap-1 rounded-2xl bg-surface py-1.5 pr-1.5 pl-4 shadow-soft ring-1 ring-line">
    <div className="min-w-0 flex-1">
      <p lang={state.track.locale} className="study-text truncate text-[15px] font-semibold">{state.track.text}</p>
      {state.track.translation && <p className="truncate text-xs text-ink-2">{state.track.translation}</p>}
    </div>
    <button type="button" onClick={() => audio.skip(-1)} aria-label="이전" className={`${control} max-sm:hidden`}><SkipBack size={18} /></button>
    <button type="button" onClick={audio.toggle} aria-label={playing ? '일시정지' : '재생'} className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-bg">
      {playing ? <Pause size={18} fill="currentColor" strokeWidth={0} /> : <Play size={18} fill="currentColor" strokeWidth={0} />}
    </button>
    <button type="button" onClick={() => audio.skip(1)} aria-label="다음" className={control}><SkipForward size={18} /></button>
    <button type="button" onClick={audio.stop} aria-label="전체 듣기 끝내기" className={control}><X size={18} /></button>
  </section>
}
