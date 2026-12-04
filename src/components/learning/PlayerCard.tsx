import { ChevronDown, Pause, Play, Repeat, SkipBack, SkipForward, Square } from 'lucide-react'
import type { ReactNode } from 'react'
import { cx } from '../ui/cx.ts'

/** The pink "now playing" card shared by the listening page and the expanded mini player. */
export function PlayerCard({ label, counter, text, translation, locale, repeat, speakingMeaning, example, running, active, onToggle, onPrev, onNext, onStop, onCollapse, footer }: {
  label: ReactNode
  counter: string
  text?: string
  translation?: string
  locale?: string
  repeat?: string
  speakingMeaning?: boolean
  /** The text shown is an example sentence of the current item. */
  example?: boolean
  running: boolean
  active: boolean
  onToggle: () => void
  onPrev: () => void
  onNext: () => void
  onStop?: () => void
  onCollapse?: () => void
  footer?: ReactNode
}) {
  return <section data-module="listening" aria-label="지금 듣는 항목" className="overflow-hidden rounded-[28px] border-b-[6px] border-[var(--mod-edge)] bg-mod p-6 text-on-mod lg:p-8">
    <div className="flex items-center gap-2 text-sm font-bold text-on-mod/80 tabular-nums">
      <span className="min-w-0 flex-1 truncate">{label}</span>
      <span aria-live="polite">{counter}</span>
      {onCollapse && <button type="button" onClick={onCollapse} aria-label="플레이어 접기" className="-mr-2 grid size-10 place-items-center rounded-full hover:bg-on-mod/15"><ChevronDown size={22} strokeWidth={2.6} /></button>}
    </div>
    <div className="flex min-h-40 flex-col items-center justify-center py-5 text-center">
      {text ? <>
        {example && <p className="mb-2 rounded-full bg-on-mod/15 px-3 py-0.5 text-xs font-bold">예문</p>}
        <p lang={locale} className={cx('study-text leading-snug font-extrabold transition-opacity', example ? 'text-[22px] lg:text-[26px]' : 'text-[28px] lg:text-[34px]', speakingMeaning && 'opacity-60')}>{text}</p>
        {translation && <p className={cx('mt-3 text-[17px] font-medium text-on-mod/85', speakingMeaning && '!text-on-mod font-bold')}>{translation}</p>}
        {repeat && <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-on-mod/18 px-3 py-1 text-sm font-bold tabular-nums"><Repeat size={14} strokeWidth={2.6} />{repeat}</p>}
      </> : <p className="text-on-mod/70">항목이 없어요</p>}
    </div>
    <div className="flex items-center justify-center gap-6">
      <button type="button" disabled={!active} onClick={onPrev} aria-label="이전 항목" className="grid size-12 place-items-center rounded-full hover:bg-on-mod/15 disabled:opacity-40"><SkipBack size={24} fill="currentColor" /></button>
      <button type="button" onClick={onToggle} disabled={!text} aria-label={running ? '일시정지' : '재생'}
        className="grid size-20 place-items-center rounded-full bg-surface text-mod-ink shadow-[0_4px_0_0_rgb(0_0_0/0.18)] transition-transform active:translate-y-1 active:shadow-none disabled:opacity-40">
        {running ? <Pause size={32} fill="currentColor" strokeWidth={0} /> : <Play size={32} fill="currentColor" strokeWidth={0} className="translate-x-0.5" />}
      </button>
      <button type="button" disabled={!active} onClick={onNext} aria-label="다음 항목" className="grid size-12 place-items-center rounded-full hover:bg-on-mod/15 disabled:opacity-40"><SkipForward size={24} fill="currentColor" /></button>
    </div>
    <div className="mt-3 flex h-11 justify-center">
      {active && onStop && <button type="button" onClick={onStop} className="inline-flex items-center gap-1.5 rounded-full px-4 text-sm font-bold text-on-mod/85 hover:bg-on-mod/15"><Square size={12} fill="currentColor" />그만 듣기</button>}
    </div>
    {footer}
  </section>
}

export const playerRepeat = (repetition: number, repeats: number) => repeats === 1 ? undefined : `${repetition} / ${Number.isFinite(repeats) ? repeats : '∞'}`
