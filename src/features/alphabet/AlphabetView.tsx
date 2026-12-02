import { useState } from 'react'
import { playTrack, useTrackState } from '../../components/learning/AudioButton.tsx'
import { PlayAllButton } from '../../components/learning/PlayAllButton.tsx'
import { cx } from '../../components/ui/cx.ts'
import { toTrack } from '../../core/content/tracks.ts'
import type { LessonItem } from '../../types/content.ts'
import type { ModuleViewProps } from '../module/ModulePage.tsx'
import { SectionHeading } from '../module/ModulePage.tsx'

const THAI_CLASS = {
  middle: { label: '중자음', dot: 'bg-[#2f6bff]' },
  high: { label: '고자음', dot: 'bg-[#ea3f55]' },
  low: { label: '저자음', dot: 'bg-[#1fae6a]' },
} as const

const classOf = (item: LessonItem) => item.details?.locale === 'th-TH' ? item.details.consonantClass : undefined
const obsolete = (item: LessonItem) => item.details?.locale === 'th-TH' && item.details.obsolete === true

/** A letter tile: tapping plays the letter's name or example word and shows its details. */
function LetterTile({ item, selected, onSelect }: { item: LessonItem; selected: boolean; onSelect: () => void }) {
  const state = useTrackState(item.id)
  const consonantClass = classOf(item)
  const playing = state === 'active' || state === 'paused'
  return <button type="button" aria-label={`${item.text} ${item.pronunciation ?? ''} 듣기`} aria-pressed={selected}
    onClick={() => { playTrack(toTrack(item)); onSelect() }}
    className={cx('press relative flex aspect-square w-full flex-col items-center justify-center p-2',
      (playing || selected) && '!border-mod !bg-mod-soft', obsolete(item) && 'opacity-50')}>
    {consonantClass && <span aria-hidden className={cx('absolute top-2.5 left-2.5 size-2.5 rounded-full', THAI_CLASS[consonantClass].dot)} />}
    <span lang={item.locale} className={cx('study-text text-[34px] leading-none font-bold lg:text-[38px]', playing && 'text-mod')}>{item.text}</span>
    {item.pronunciation && <span lang={item.locale} className="study-text mt-2 max-w-full truncate text-xs font-medium text-ink-2">{item.pronunciation}</span>}
    {obsolete(item) && <span className="mt-0.5 text-[11px] font-bold text-ink-3">현재 미사용</span>}
  </button>
}

function Detail({ item }: { item: LessonItem }) {
  const consonantClass = classOf(item)
  return <div aria-live="polite" className="card animate-pop mb-3 flex items-center gap-4 !border-mod/40 bg-mod-soft px-5 py-4">
    <span lang={item.locale} className="study-text text-[42px] leading-none font-bold text-mod">{item.text}</span>
    <div className="min-w-0 flex-1">
      <p className="text-[17px] font-extrabold">{item.translation}</p>
      <p className="text-sm text-ink-2">
        {[item.pronunciation && <span key="p" lang={item.locale} className="study-text">{item.pronunciation}</span>, item.note, consonantClass && THAI_CLASS[consonantClass].label]
          .filter(Boolean).flatMap((part, index) => index ? [' · ', part] : [part])}
      </p>
    </div>
  </div>
}

export function AlphabetView({ collections, language }: ModuleViewProps) {
  const [selected, setSelected] = useState<string>()
  return <>
    {language.locale === 'th-TH' && <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold text-ink-2">
      {Object.values(THAI_CLASS).map(({ label, dot }) => <span key={label} className="inline-flex items-center gap-1.5"><span className={cx('size-2.5 rounded-full', dot)} />{label}</span>)}
    </p>}
    {collections.map((collection) => {
      const current = collection.items.find((item) => item.id === selected)
      return <section key={collection.id} aria-labelledby={collection.id}>
        <SectionHeading id={collection.id} title={collection.title} count={collection.items.length}
          action={collections.length > 1 && <PlayAllButton variant="link" label="모두 듣기" tracks={collection.items.map((item) => toTrack(item))} queueId={collection.id} />} />
        {collection.intro && <p className="mb-4 text-[15px] leading-relaxed text-ink-2">{collection.intro}</p>}
        {current && <Detail item={current} />}
        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
          {collection.items.map((item) => <LetterTile key={item.id} item={item} selected={item.id === selected} onSelect={() => setSelected(item.id)} />)}
        </div>
      </section>
    })}
  </>
}
