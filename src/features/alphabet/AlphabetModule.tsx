import { useCallback, useState } from 'react'
import { TopBar } from '../../components/layout/TopBar.tsx'
import { playTrack, useTrackState } from '../../components/learning/AudioButton.tsx'
import { PlayAllButton } from '../../components/learning/PlayAllButton.tsx'
import { SettingsButton } from '../../components/learning/PlaybackSettings.tsx'
import { LoadError, Loading } from '../../components/ui/Status.tsx'
import { cx } from '../../components/ui/cx.ts'
import { loadUnits } from '../../core/content/load.ts'
import { toTrack } from '../../core/content/tracks.ts'
import { useView } from '../../hooks/stores.ts'
import { useResource } from '../../hooks/useResource.ts'
import type { Language, LessonItem, ModuleConfig } from '../../types/content.ts'
import { MODULE_ICONS } from '../module/meta.ts'

const THAI_CLASS = {
  middle: { label: '중자음', dot: 'bg-[#2f6bff]' },
  high: { label: '고자음', dot: 'bg-[#ea3f55]' },
  low: { label: '저자음', dot: 'bg-[#1fae6a]' },
} as const

const classOf = (item: LessonItem) => item.details?.locale === 'th-TH' ? item.details.consonantClass : undefined
const obsolete = (item: LessonItem) => item.details?.locale === 'th-TH' && item.details.obsolete === true

function LetterTile({ item, selected, onSelect }: { item: LessonItem; selected: boolean; onSelect: () => void }) {
  const state = useTrackState(item.id)
  const view = useView()
  const consonantClass = classOf(item)
  const playing = state === 'active' || state === 'paused'
  return <button type="button" data-follow={item.id} aria-label={`${item.text} ${item.pronunciation ?? ''} 듣기`} aria-pressed={selected}
    onClick={() => { playTrack(toTrack(item)); onSelect() }}
    className={cx('press relative flex aspect-square w-full flex-col items-center justify-center p-2',
      (playing || selected) && '!border-mod !bg-mod-soft', obsolete(item) && 'opacity-50')}>
    {consonantClass && <span aria-hidden className={cx('absolute top-2.5 left-2.5 size-2.5 rounded-full', THAI_CLASS[consonantClass].dot)} />}
    <span lang={item.locale} className={cx('study-text text-[34px] leading-none font-bold lg:text-[38px]', playing && 'text-mod-ink')}>{item.text}</span>
    {view.pronunciation && item.pronunciation && <span lang={item.locale} className="study-text mt-2 max-w-full truncate text-xs font-medium text-ink-2">{item.pronunciation}</span>}
    {obsolete(item) && <span className="mt-0.5 text-[11px] font-bold text-ink-3">현재 미사용</span>}
  </button>
}

function Detail({ item }: { item: LessonItem }) {
  const consonantClass = classOf(item)
  return <div aria-live="polite" className="card mb-3 flex min-h-[84px] items-center gap-4 !border-mod/40 bg-mod-soft px-5 py-3">
    <span lang={item.locale} className="study-text text-[40px] leading-none font-bold text-mod-ink">{item.text}</span>
    <div className="min-w-0 flex-1">
      <p className="text-[17px] font-extrabold">{item.translation}</p>
      <p className="text-sm text-ink-2">
        {[item.pronunciation && <span key="p" lang={item.locale} className="study-text">{item.pronunciation}</span>, item.note, consonantClass && THAI_CLASS[consonantClass].label]
          .filter(Boolean).flatMap((part, index) => index ? [' · ', part] : [part])}
      </p>
    </div>
  </div>
}

/** Scripts are finite, so the alphabet module shows all its units on one page. */
export function AlphabetModule({ language, module }: { language: Language; module: ModuleConfig }) {
  const [selected, setSelected] = useState<string>()
  const loader = useCallback((key: string) => loadUnits(key.split('|')), [])
  const units = useResource(module.units.map((unit) => unit.path).join('|'), loader)
  const Icon = MODULE_ICONS.alphabet
  return <div data-module="alphabet">
    <TopBar back={`/learn/${language.locale}`} title={language.name} right={<SettingsButton />} />
    <header className="flex items-start gap-4 pt-1 pb-4">
      <span className="grid size-14 shrink-0 place-items-center rounded-[18px] border-b-4 border-[var(--mod-edge)] bg-mod text-on-mod"><Icon size={28} strokeWidth={2.3} /></span>
      <div><h1 className="text-[26px] leading-tight font-extrabold tracking-tight">{module.title}</h1><p className="mt-0.5 text-[15px] text-ink-2">{module.description}</p></div>
    </header>
    {language.locale === 'th-TH' && <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold text-ink-2">
      {Object.values(THAI_CLASS).map(({ label, dot }) => <span key={label} className="inline-flex items-center gap-1.5"><span className={cx('size-2.5 rounded-full', dot)} />{label}</span>)}
    </p>}
    {units.error ? <LoadError retry={units.retry} /> : !units.value ? <Loading /> : units.value.map((unit) => {
      const current = unit.items.find((item) => item.id === selected)
      return <section key={unit.id} aria-labelledby={unit.id} className="mt-7">
        <div className="mb-2 flex min-h-11 items-center gap-2">
          <h2 id={unit.id} className="flex-1 text-lg font-extrabold">{unit.title}<span className="ml-2 text-[15px] font-bold text-ink-3">{unit.items.length}</span></h2>
          <PlayAllButton variant="link" label="모두 듣기" tracks={unit.items.map((item) => toTrack(item))} queueId={unit.id} />
        </div>
        {unit.description && <p className="mb-4 text-[15px] leading-relaxed text-ink-2">{unit.description}</p>}
        {current && <Detail item={current} />}
        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
          {unit.items.map((item) => <LetterTile key={item.id} item={item} selected={item.id === selected} onSelect={() => setSelected(item.id)} />)}
        </div>
      </section>
    })}
  </div>
}
