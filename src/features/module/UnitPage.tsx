import { ArrowRight, GalleryHorizontal, Lightbulb, Target } from 'lucide-react'
import { Fragment, useEffect, useMemo } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { TopBar } from '../../components/layout/TopBar.tsx'
import { PlayAllButton } from '../../components/learning/PlayAllButton.tsx'
import { CardList, StudyCard } from '../../components/learning/StudyCard.tsx'
import { StudyControls } from '../../components/learning/StudyToolbar.tsx'
import { LoadError, Loading } from '../../components/ui/Status.tsx'
import { toTracks } from '../../core/content/tracks.ts'
import { progress } from '../../core/progress/store.ts'
import { useLanguage, useUnit } from '../../hooks/useLanguage.ts'
import { DialogueView } from '../dialogues/DialogueView.tsx'
import { CARD_MODULES, LEVEL_LABELS, unitLabel } from './meta.ts'

export function UnitPage() {
  const { locale: param, module: type, unit: unitId } = useParams()
  const { locale, config, language, invalid } = useLanguage(param)
  const { module, unit, collection } = useUnit(config.value, type, unitId)
  const tracks = useMemo(() => collection.value ? toTracks(collection.value.items) : [], [collection.value])

  useEffect(() => { if (locale && module) progress.visit(locale, module.type) }, [locale, module])

  if (invalid) return <Navigate replace to="/languages" />
  if (config.value && (!module || !unit)) return <Navigate replace to={module ? `/learn/${locale}/${module.type}` : `/learn/${locale}`} />
  // One sticky line: back, title and the study controls (cover, expand all, settings).
  const top = <TopBar pinned back={`/learn/${param}/${type}`} title={module?.title}
    right={language && <StudyControls languageName={language.name} expandable={module?.type !== 'dialogues'} />} />
  if (config.error) return <>{top}<LoadError retry={config.retry} /></>
  if (!config.value || !module || !unit || !language || !locale) return <>{top}<Loading /></>

  const data = collection.value
  const cards = CARD_MODULES.includes(module.type)
  const position = module.units.indexOf(unit)
  const next = module.units[position + 1]
  const listen = <PlayAllButton tracks={tracks} queueId={unit.id} ordered={module.type === 'dialogues'} onStart={() => progress.listened(locale, module.type)}
    label={module.type === 'dialogues' ? '대화 듣기' : module.type === 'grammar' ? '예문 듣기' : '전체 듣기'} className="w-full" />

  // The title carries the group (HSK 1급 명사), so the line above only adds what it doesn't repeat.
  const title = unitLabel(unit)
  const group = unit.derived ? (unit.derived.kind === 'examples' ? '단어 예문' : '문법 예문') : unit.group ?? `${unit.level} ${LEVEL_LABELS[unit.level]}`
  const kicker = [group, unit.topic].filter((part): part is string => Boolean(part) && !title.includes(part!))
  return <div data-module={module.type}>
    {top}
    <header className={kicker.length ? "pt-1 pb-5" : "pt-4 pb-5"}>
      {kicker.length > 0 && <p className="mb-1 flex items-center gap-2 text-sm font-bold text-mod-ink">
        {kicker.map((part, index) => <Fragment key={part}>{index > 0 && <span className="text-ink-3">·</span>}<span>{part}</span></Fragment>)}
      </p>}
      <h1 className="text-[26px] leading-tight font-extrabold tracking-tight">{title}</h1>
      {unit.description && <p className="mt-1.5 text-[15px] leading-relaxed text-ink-2">{unit.description}</p>}
    </header>

    {collection.error ? <LoadError retry={collection.retry} /> : !data ? <Loading /> : <>
      {module.type === 'grammar' && (data.explanation?.length || data.points?.length) ? <section aria-label="설명" className="mb-7">
        <div className="space-y-3.5 text-[16px] leading-[1.8]">{data.explanation?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</div>
        {data.points && <div className="mt-5 rounded-[20px] bg-mod-soft p-5">
          <p className="mb-2 flex items-center gap-2 text-sm font-extrabold text-mod-ink"><Lightbulb size={17} strokeWidth={2.4} />핵심 정리</p>
          <ul className="space-y-1.5">{data.points.map((point) => <li key={point} className="flex gap-2.5 text-[15px] leading-relaxed font-semibold">
            <span aria-hidden className="mt-[0.6em] size-1.5 shrink-0 rounded-full bg-mod" />{point}</li>)}</ul>
        </div>}
        <h2 className="mt-8 text-lg font-extrabold">예문</h2>
      </section> : null}

      <div className={cards ? 'mb-4 grid grid-cols-2 gap-3' : 'mb-4'}>
        {listen}
        {cards && <Link to={`/cards/${locale}/${module.type}/${unit.id}`} className="btn btn-ghost"><GalleryHorizontal size={18} />카드 보기</Link>}
        {cards && <Link to={`/practice/${locale}/setup?units=${unit.id}`} className="btn btn-ghost col-span-2"><Target size={18} />이 단원으로 퀴즈</Link>}
      </div>

      {module.type === 'dialogues' ? <DialogueView items={data.items} tracks={tracks} />
        : <CardList>{data.items.map((item, index) => <StudyCard key={item.id} item={item} track={tracks[index]} showMark={cards} />)}</CardList>}

      {/* Navigation, not content: a solid module-coloured block so it never reads as another study card. */}
      {next ? <Link to={`/learn/${locale}/${module.type}/${next.id}`}
        className="mt-10 flex items-center gap-4 rounded-[22px] bg-mod px-5 py-4 text-on-mod tile-press">
        <span className="min-w-0 flex-1"><span className="block text-sm font-bold text-on-mod/80">다음 단원</span><span className="block truncate text-lg font-extrabold">{unitLabel(next)}</span></span>
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-surface text-mod-ink"><ArrowRight size={22} strokeWidth={2.6} /></span>
      </Link> : <Link to={`/learn/${locale}/${module.type}`}
        className="mt-10 flex items-center gap-4 rounded-[22px] border-2 border-dashed border-mod/50 bg-mod-soft px-5 py-4 text-mod-ink">
        <span className="min-w-0 flex-1"><span className="block text-sm font-bold">마지막 단원이에요</span><span className="block text-lg font-extrabold">{module.title} 목록으로</span></span>
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-mod text-on-mod"><ArrowRight size={22} strokeWidth={2.6} /></span>
      </Link>}
    </>}
  </div>
}
