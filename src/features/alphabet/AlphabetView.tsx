import { useState } from 'react'
import { playTrack, useTrackState } from '../../components/learning/AudioButton.tsx'
import { PlayAllButton } from '../../components/learning/PlayAllButton.tsx'
import { cx } from '../../components/ui/cx.ts'
import { toTrack } from '../../core/content/tracks.ts'
import type { LessonItem } from '../../types/content.ts'
import type { ModuleViewProps } from '../module/ModulePage.tsx'
import { SectionHeading } from '../module/ModulePage.tsx'

const THAI_CLASS = {
  middle: { label: '중자음', dot: 'bg-sky-500' },
  high: { label: '고자음', dot: 'bg-rose-500' },
  low: { label: '저자음', dot: 'bg-emerald-500' },
} as const

function classOf(item: LessonItem) {
  return item.details?.locale === 'th-TH' ? item.details.consonantClass : undefined
}
function obsolete(item: LessonItem) {
  return item.details?.locale === 'th-TH' && item.details.obsolete === true
}

/** A letter tile: the whole tile plays the letter's name or example word. */
function LetterTile({ item, selected, onSelect }: { item: LessonItem; selected: boolean; onSelect: () => void }) {
  const track = toTrack(item)
  const state = useTrackState(item.id)
  const consonantClass = classOf(item)
  const playing = state === 'active' || state === 'paused'
  return <button type="button" aria-label={`${item.text} ${item.pronunciation ?? ''} 듣기`} aria-pressed={selected}
    onClick={() => { playTrack(track); onSelect() }}
    className={cx('relative flex aspect-square flex-col items-center justify-center rounded-2xl bg-surface p-2 shadow-soft transition-[box-shadow,transform] active:scale-[0.97]',
      playing || selected ? 'ring-2 ring-accent' : 'ring-0', obsolete(item) && 'opacity-55')}>
    {consonantClass && <span aria-hidden className={cx('absolute top-2.5 left-2.5 size-2 rounded-full', THAI_CLASS[consonantClass].dot)} />}
    <span lang={item.locale} className={cx('study-text text-[34px] leading-none font-semibold lg:text-[40px]', playing && 'text-accent')}>{item.text}</span>
    {item.pronunciation && <span lang={item.locale} className="study-text mt-2 max-w-full truncate text-xs text-ink-2">{item.pronunciation}</span>}
    {obsolete(item) && <span className="mt-0.5 text-[11px] font-medium text-ink-3">현재 미사용</span>}
  </button>
}

function Detail({ item }: { item: LessonItem }) {
  const consonantClass = classOf(item)
  return <div aria-live="polite" className="mb-4 flex items-center gap-4 rounded-2xl bg-accent-soft px-5 py-4">
    <span lang={item.locale} className="study-text text-[40px] leading-none font-semibold text-accent">{item.text}</span>
    <div className="min-w-0 flex-1">
      <p className="font-semibold">{item.translation}</p>
      <p className="text-sm text-ink-2">
        {[item.pronunciation && <span key="p" lang={item.locale} className="study-text">{item.pronunciation}</span>, item.note, consonantClass && THAI_CLASS[consonantClass].label]
          .filter(Boolean).flatMap((part, index) => index ? [' · ', part] : [part])}
      </p>
    </div>
  </div>
}

export function AlphabetView({ collections, language }: ModuleViewProps) {
  const [selected, setSelected] = useState<string>()
  const showLegend = language.locale === 'th-TH'
  return <>
    {showLegend && <p className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-2">
      {Object.values(THAI_CLASS).map(({ label, dot }) => <span key={label} className="inline-flex items-center gap-1.5"><span className={cx('size-2 rounded-full', dot)} />{label}</span>)}
    </p>}
    {collections.map((collection) => {
      const current = collection.items.find((item) => item.id === selected)
      return <section key={collection.id} aria-labelledby={collection.id}>
        <SectionHeading id={collection.id} title={collection.title} count={collection.items.length}
          action={collections.length > 1 && <PlayAllButton variant="quiet" label="이 묶음 듣기" tracks={collection.items.map((item) => toTrack(item))} queueId={collection.id} />} />
        {collection.intro && <p className="mb-4 text-[15px] leading-relaxed text-ink-2">{collection.intro}</p>}
        {current && <Detail item={current} />}
        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 lg:grid-cols-5">
          {collection.items.map((item) => <LetterTile key={item.id} item={item} selected={item.id === selected} onSelect={() => setSelected(item.id)} />)}
        </div>
      </section>
    })}
  </>
}
