import { ChevronDown } from 'lucide-react'
import { useState, useSyncExternalStore } from 'react'
import { playTrack, useTrackState } from './AudioButton.tsx'
import { Concealable } from './Concealable.tsx'
import { FavoriteButton } from './FavoriteButton.tsx'
import { GenderMarks } from './GenderMarks.tsx'
import { cx } from '../ui/cx.ts'
import { asset } from '../../core/content/load.ts'
import { expandStore } from '../../core/storage/expand.ts'
import { exampleTrack, toTrack } from '../../core/content/tracks.ts'
import type { Track } from '../../core/audio/engine.ts'
import { useProgress, useView } from '../../hooks/stores.ts'
import type { LessonItem } from '../../types/content.ts'

/** Plays on tap/Enter unless the tap ended a text selection. */
export function playableProps(track: Track, label = `${track.text} 듣기`) {
  return {
    role: 'button', tabIndex: 0, 'aria-label': label,
    onClick: () => { if (!window.getSelection()?.toString()) playTrack(track) },
    onKeyDown: (event: React.KeyboardEvent) => {
      if (event.target !== event.currentTarget) return
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); playTrack(track) }
    },
  } as const
}

/** Original + pronunciation, covered together when the original is hidden. */
export function OriginalBlock({ item, playing, size = 'md' }: { item: LessonItem; playing: boolean; size?: 'md' | 'lg' }) {
  const view = useView()
  return <Concealable covered={!view.original} label="원문" className="w-fit max-w-full">
    <p lang={item.locale} className={cx('study-text font-semibold transition-colors', size === 'lg' ? 'text-[22px] leading-snug' : 'text-[19px] leading-snug', playing && 'text-primary')}>{item.text}<GenderMarks item={item} /></p>
    {view.pronunciation && item.pronunciation && <p className="mt-0.5 text-sm text-ink-3">{item.pronunciation}</p>}
  </Concealable>
}

export function TranslationBlock({ text, className = 'mt-1 text-[15px] leading-relaxed text-ink-2' }: { text: string; className?: string }) {
  const view = useView()
  return <Concealable covered={!view.translation} label="뜻" className={cx('w-fit max-w-full', className)}>
    <p lang="ko">{text}</p>
  </Concealable>
}

/**
 * A playable example sentence. `plain` (inside an expanded card) has no box of its own — the card
 * is already the container; `boxed` frames it on the large flashcard.
 */
export function ExampleLine({ item, index, variant = 'boxed' }: { item: LessonItem; index: number; variant?: 'plain' | 'boxed' }) {
  const example = item.examples![index]
  const track = exampleTrack(item, example, index)
  const state = useTrackState(track.id)
  const view = useView()
  return <div {...playableProps(track)} className={variant === 'plain'
    ? '-mx-2 cursor-pointer rounded-lg px-2 py-1 hover:bg-bg-2'
    : 'cursor-pointer rounded-xl bg-bg-2 px-3.5 py-2.5 hover:bg-line'}>
    <p lang={item.locale} className={cx('study-text text-[16px] font-semibold', (state === 'active' || state === 'paused') && 'text-primary')}>{example.text}</p>
    {view.pronunciation && example.pronunciation && <p className="text-[13px] text-ink-3">{example.pronunciation}</p>}
    <p className="text-sm text-ink-2">{example.translation}</p>
  </div>
}

/**
 * The study card used for words, sentences and grammar examples. Tapping the card plays it;
 * the right column has the favourite star and, when there is more, an expand toggle that reveals
 * the note and example sentences. A coloured segment on the right border shows known / unknown.
 */
export function StudyCard({ item, track = toTrack(item), showMark = false }: { item: LessonItem; track?: Track; showMark?: boolean }) {
  const state = useTrackState(track.id)
  const { marks } = useProgress()
  // Own toggle until the next "expand / collapse all".
  const expand = useSyncExternalStore(expandStore.subscribe, expandStore.get)
  const [own, setOwn] = useState<{ generation: number; open: boolean }>()
  const open = own?.generation === expand.generation ? own.open : expand.all
  const setOpen = (value: boolean) => setOwn({ generation: expand.generation, open: value })
  const mark = showMark ? marks[item.id] : undefined
  const hasMore = Boolean(item.note || item.examples?.length)
  const playing = state === 'active' || state === 'paused'
  return <li data-follow={track.id} className={cx('card relative scroll-my-24 transition-colors', playing && '!border-primary/50')}>
    {mark && mark !== 'new' && <span aria-label={mark === 'known' ? '아는 항목' : '모르는 항목'}
      className={cx('absolute top-4 -right-[2px] h-10 w-[4px] rounded-l-full', mark === 'known' ? 'bg-success' : 'bg-danger')} />}
    <div className="flex">
      <div {...playableProps(track)} className="flex min-w-0 flex-1 cursor-pointer items-center gap-3.5 py-4 pl-4">
        {item.image && <img src={asset(item.image.path)} alt="" loading="lazy" decoding="async" className="size-14 shrink-0 rounded-2xl bg-bg-2 object-cover" />}
        <div className="min-w-0 flex-1">
          <OriginalBlock item={item} playing={playing} />
          <TranslationBlock text={item.translation} />
        </div>
      </div>
      <div className="flex w-12 shrink-0 flex-col items-center py-1.5 pr-1">
        <FavoriteButton id={item.id} text={item.text} />
        {hasMore && <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? '설명 접기' : '설명 펼치기'} className="icon-btn">
          <ChevronDown size={22} strokeWidth={2.4} className={cx('transition-transform', open && 'rotate-180')} />
        </button>}
      </div>
    </div>
    {open && hasMore && <div className="animate-pop space-y-1.5 border-t-2 border-line px-4 pt-2.5 pb-3">
      {item.note && <p className="text-[15px] leading-relaxed whitespace-pre-line text-ink-2">{item.note}</p>}
      {item.examples?.map((_, index) => <ExampleLine key={index} item={item} index={index} variant="plain" />)}
    </div>}
  </li>
}

export function CardList({ children }: { children: React.ReactNode }) {
  return <ul className="space-y-2.5">{children}</ul>
}
