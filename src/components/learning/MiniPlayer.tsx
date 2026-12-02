import { Pause, Play, RotateCcw, SkipBack, SkipForward, X } from 'lucide-react'
import { audio } from '../../core/audio/browser.ts'
import { usePlayback } from '../../hooks/stores.ts'

/** Shown only during a "play all" session (never for single taps), or to report a playback error. */
export function MiniPlayer({ hideQueue }: { hideQueue: boolean }) {
  const state = usePlayback()
  if (state.phase === 'error') return <div role="alert" className="animate-pop flex items-center gap-2 rounded-[20px] bg-danger py-2 pr-2 pl-4 text-white">
    <p className="min-w-0 flex-1 text-[15px] leading-snug font-semibold">{state.error}</p>
    <button type="button" onClick={audio.retry} className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-white/20 px-3.5 text-sm font-bold"><RotateCcw size={16} />다시 시도</button>
    <button type="button" onClick={audio.stop} aria-label="닫기" className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-white/15"><X size={20} /></button>
  </div>
  if (hideQueue || state.mode !== 'queue' || !state.track || state.phase === 'idle') return null
  const playing = state.phase !== 'paused'
  return <section aria-label="전체 듣기" className="animate-pop flex items-center gap-1 rounded-[20px] bg-[#15171c] py-2 pr-2 pl-4 text-white dark:bg-[#262a35]">
    <div className="min-w-0 flex-1">
      <p lang={state.track.locale} className="study-text truncate text-[15px] font-bold">{state.track.text}</p>
      {state.track.translation && <p className="truncate text-[13px] text-white/65">{state.track.translation}</p>}
    </div>
    <button type="button" onClick={() => audio.skip(-1)} aria-label="이전" className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-white/10"><SkipBack size={20} fill="currentColor" /></button>
    <button type="button" onClick={audio.toggle} aria-label={playing ? '일시정지' : '재생'} className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-[#15171c]">
      {playing ? <Pause size={18} fill="currentColor" strokeWidth={0} /> : <Play size={18} fill="currentColor" strokeWidth={0} className="translate-x-px" />}
    </button>
    <button type="button" onClick={() => audio.skip(1)} aria-label="다음" className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-white/10"><SkipForward size={20} fill="currentColor" /></button>
    <button type="button" onClick={audio.stop} aria-label="전체 듣기 끝내기" className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-white/10"><X size={20} /></button>
  </section>
}
