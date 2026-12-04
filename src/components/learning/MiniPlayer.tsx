import { ChevronUp, Pause, Play, RotateCcw, SkipBack, SkipForward, X } from 'lucide-react'
import { useState } from 'react'
import { audio } from '../../core/audio/browser.ts'
import { usePlayback, useSettings } from '../../hooks/stores.ts'
import { PlayerCard, playerRepeat } from './PlayerCard.tsx'

const control = 'grid size-11 shrink-0 place-items-center rounded-full hover:bg-bg/10'

/**
 * Shown only during a "play all" session (never for single taps), or to report a playback error.
 * Tapping the bar expands it into the full player card; the chevron collapses it again.
 */
export function MiniPlayer({ hideQueue }: { hideQueue: boolean }) {
  const state = usePlayback()
  const settings = useSettings()
  const [expanded, setExpanded] = useState(false)
  if (state.phase === 'error') return <div role="alert" className="animate-pop flex items-center gap-2 rounded-[20px] bg-danger py-2 pr-2 pl-4 text-on-color">
    <p className="min-w-0 flex-1 text-[15px] leading-snug font-semibold">{state.error}</p>
    <button type="button" onClick={audio.retry} className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-on-color/20 px-3.5 text-sm font-bold"><RotateCcw size={16} />다시 시도</button>
    <button type="button" onClick={audio.stop} aria-label="닫기" className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-on-color/15"><X size={20} /></button>
  </div>
  if (hideQueue || state.mode !== 'queue' || !state.track || state.phase === 'idle') return null
  const playing = state.phase !== 'paused'
  const meaning = state.part.startsWith('meaning')

  if (expanded) return <div className="animate-pop">
    <PlayerCard label="전체 듣기" counter={`${state.index + 1} / ${state.total}`} text={state.part === 'example' && state.spoken ? state.spoken.text : state.track.text}
      translation={state.part === 'example' && state.spoken ? state.spoken.translation : state.track.translation} example={state.part === 'example'}
      locale={state.track.locale} running={playing} active repeat={playerRepeat(state.repetition, settings.repeats)} speakingMeaning={meaning}
      onToggle={audio.toggle} onPrev={() => audio.skip(-1)} onNext={() => audio.skip(1)} onStop={audio.stop} onCollapse={() => setExpanded(false)} />
  </div>

  return <section aria-label="전체 듣기" className="animate-pop flex items-center gap-0.5 rounded-[20px] bg-ink py-2 pr-1.5 pl-2 text-bg">
    <button type="button" onClick={() => setExpanded(true)} aria-label="플레이어 펼치기" className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-2xl px-2 text-left hover:bg-bg/5">
      <span className="min-w-0 flex-1">
        <span lang={state.track.locale} className="study-text block truncate text-[15px] font-bold">{state.track.text}</span>
        {state.track.translation && <span className="block truncate text-[13px] text-bg/65">{state.track.translation}</span>}
      </span>
      <ChevronUp size={18} className="shrink-0 text-bg/60" />
    </button>
    <button type="button" onClick={() => audio.skip(-1)} aria-label="이전" className={control}><SkipBack size={20} fill="currentColor" /></button>
    <button type="button" onClick={audio.toggle} aria-label={playing ? '일시정지' : '재생'} className="grid size-11 shrink-0 place-items-center rounded-full bg-bg text-ink">
      {playing ? <Pause size={18} fill="currentColor" strokeWidth={0} /> : <Play size={18} fill="currentColor" strokeWidth={0} className="translate-x-px" />}
    </button>
    <button type="button" onClick={() => audio.skip(1)} aria-label="다음" className={control}><SkipForward size={20} fill="currentColor" /></button>
    <button type="button" onClick={audio.stop} aria-label="전체 듣기 끝내기" className={control}><X size={20} /></button>
  </section>
}
