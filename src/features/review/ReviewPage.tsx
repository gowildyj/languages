import { CalendarCheck, GalleryHorizontal, Star, Target } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { TopBar } from '../../components/layout/TopBar.tsx'
import { PlayAllButton } from '../../components/learning/PlayAllButton.tsx'
import { CardList, StudyCard } from '../../components/learning/StudyCard.tsx'
import { StudyControls } from '../../components/learning/StudyToolbar.tsx'
import { Segmented } from '../../components/ui/Segmented.tsx'
import { Empty, LoadError, Loading } from '../../components/ui/Status.tsx'
import { loadItemsByIds } from '../../core/content/load.ts'
import { toTrack } from '../../core/content/tracks.ts'
import { usePrefs, useProgress } from '../../hooks/stores.ts'
import { dueIds, nextReview } from '../../hooks/useReview.ts'
import { DAY, startOfDay } from '../../core/progress/srs.ts'
import { useCatalog } from '../../hooks/useLanguage.ts'
import { useResource } from '../../hooks/useResource.ts'

type Tab = 'due' | 'favorites' | 'review'

/** Loads only the units that hold saved items (favourites + unknown) of one language. */
const savedItems = async (key: string) => {
  const [locale, joined] = key.split('|')
  return (await loadItemsByIds(locale, joined ? joined.split(',') : [])).items
}

const daysUntil = (time: number) => {
  const days = Math.round((startOfDay(time) - startOfDay(Date.now())) / DAY)
  return days <= 1 ? '내일' : `${days}일 뒤`
}

/** Saved items of the language being studied, with today's spaced-repetition review first. */
export function ReviewPage() {
  const progressState = useProgress()
  const { favorites, marks, ready } = progressState
  const prefs = usePrefs()
  const catalog = useCatalog()
  const [chosenTab, setTab] = useState<Tab>()
  // Only the language being studied (chosen on the home screen).
  const locale = prefs.language ?? catalog.value?.languages[0].locale
  const language = catalog.value?.languages.find((entry) => entry.locale === locale)
  const due = useMemo(() => dueIds(progressState), [progressState])
  const savedKey = ready && locale ? `${locale}|${[...new Set([...favorites, ...Object.keys(marks).filter((id) => marks[id] === 'review'), ...due])].sort().join(',')}` : undefined
  const loaded = useResource(savedKey, useCallback(savedItems, []))
  // Keep showing the previous list while a (un)favourite reloads it, instead of flashing "loading".
  const [last, setLast] = useState<{ locale?: string; value: NonNullable<typeof loaded.value> }>()
  if (loaded.value && last?.value !== loaded.value) setLast({ locale, value: loaded.value })
  const items = { ...loaded, value: loaded.value ?? (last?.locale === locale ? last?.value : undefined) }
  const inLanguage = (id: string) => (items.value ?? []).some((item) => item.id === id)
  const dueHere = due.filter(inLanguage)
  // Open on today's review when something is due; otherwise on favourites.
  const tab: Tab = chosenTab ?? (dueHere.length ? 'due' : 'favorites')
  const wanted = useMemo(() => new Set(tab === 'due' ? due : tab === 'favorites' ? favorites : Object.keys(marks).filter((id) => marks[id] === 'review')), [tab, due, favorites, marks])
  const list = (items.value ?? []).filter(({ id }) => wanted.has(id))
  if (tab === 'due') list.sort((a, b) => due.indexOf(a.id) - due.indexOf(b.id))
  const prefix = locale ? `${locale.split('-')[0]}-` : ''
  const upcoming = tab === 'due' && !list.length ? nextReview(progressState, (id) => id.startsWith(prefix)) : undefined

  return <div data-module="practice">
    <TopBar pinned title="복습" right={language && items.value?.some(({ id }) => wanted.has(id)) && <StudyControls languageName={language.name} expandable />} />
    <div className="h-4" aria-hidden />
    <Segmented label="복습 목록" value={tab} onChange={setTab} options={[
      { value: 'due', label: dueHere.length ? `오늘 복습 ${dueHere.length}` : '오늘 복습' }, { value: 'favorites', label: '즐겨찾기' }, { value: 'review', label: '모르는 항목' }]} />
    <div className="h-3" />
    {items.error ? <LoadError retry={items.retry} /> : !ready || !items.value || !language ? <Loading /> : !list.length
      ? tab === 'due'
        ? <Empty icon={<CalendarCheck size={30} />} title="오늘 복습은 끝났어요"
          action={<Link to={`/learn/${language.locale}`} className="btn btn-primary">학습하러 가기</Link>}>
          {upcoming ? `다음 복습: ${daysUntil(upcoming.at)} · ${upcoming.count}개` : '‘몰라요’로 표시하거나 퀴즈에서 틀린 항목이 1일 · 3일 · 7일 … 간격으로 다시 나와요.'}
        </Empty>
        : <Empty icon={tab === 'favorites' ? <Star size={30} /> : <Target size={30} />}
          title={`${language.name} ${tab === 'favorites' ? '즐겨찾기가 비어 있어요' : '모르는 항목이 없어요'}`}
          action={<Link to={`/learn/${language.locale}`} className="btn btn-primary">학습하러 가기</Link>}>
          {tab === 'favorites' ? '학습 중에 별을 누르면 여기에 모여요.' : '카드에서 ‘몰라요’를 누르거나 퀴즈에서 틀리면 여기에 모여요.'}
        </Empty>
      : <>
        {/* Practise the saved list: flashcards or quiz. */}
        <div className="mb-5 grid grid-cols-2 gap-3">
          <Link to={`/cards/${language.locale}/review/${tab}`} className="btn btn-ghost"><GalleryHorizontal size={18} />카드 보기</Link>
          <Link to={`/practice/${language.locale}/setup?review=${tab}`} className="btn btn-primary"><Target size={18} />퀴즈</Link>
        </div>
        <div className="mb-3 flex min-h-11 items-center gap-3">
          <h2 className="flex-1 text-lg font-extrabold">{language.name}<span className="ml-2 text-[15px] text-ink-3">{list.length}</span></h2>
          <PlayAllButton variant="link" tracks={list.map((item) => toTrack(item))} queueId={`review/${tab}/${language.locale}`} />
        </div>
        <CardList>{list.map((item) => <StudyCard key={item.id} item={item} showMark />)}</CardList>
      </>}
  </div>
}
