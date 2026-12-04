import { GalleryHorizontal, Star, Target } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageTitle, TopBar } from '../../components/layout/TopBar.tsx'
import { PlayAllButton } from '../../components/learning/PlayAllButton.tsx'
import { CardList, StudyCard } from '../../components/learning/StudyCard.tsx'
import { StudyToolbar } from '../../components/learning/StudyToolbar.tsx'
import { LanguageFlag } from '../../components/ui/LanguageFlag.tsx'
import { Segmented } from '../../components/ui/Segmented.tsx'
import { Empty, LoadError, Loading } from '../../components/ui/Status.tsx'
import { cx } from '../../components/ui/cx.ts'
import { loadItemsByIds } from '../../core/content/load.ts'
import { toTrack } from '../../core/content/tracks.ts'
import { usePrefs, useProgress } from '../../hooks/stores.ts'
import { useCatalog } from '../../hooks/useLanguage.ts'
import { useResource } from '../../hooks/useResource.ts'

type Tab = 'favorites' | 'review'

/** Loads only the units that hold saved items (favourites + unknown) of one language. */
const savedItems = async (key: string) => {
  const [locale, joined] = key.split('|')
  return (await loadItemsByIds(locale, joined ? joined.split(',') : [])).items
}

/** Saved items of the language being studied; other languages are one tap away. */
export function ReviewPage() {
  const { favorites, marks, ready } = useProgress()
  const prefs = usePrefs()
  const catalog = useCatalog()
  const [tab, setTab] = useState<Tab>('favorites')
  const [chosen, setChosen] = useState<string>()
  const locale = chosen ?? prefs.language ?? catalog.value?.languages[0].locale
  const language = catalog.value?.languages.find((entry) => entry.locale === locale)
  const savedKey = ready && locale ? `${locale}|${[...new Set([...favorites, ...Object.keys(marks).filter((id) => marks[id] === 'review')])].sort().join(',')}` : undefined
  const loaded = useResource(savedKey, useCallback(savedItems, []))
  // Keep showing the previous list while a (un)favourite reloads it, instead of flashing "loading".
  const [last, setLast] = useState<{ locale?: string; value: NonNullable<typeof loaded.value> }>()
  if (loaded.value && last?.value !== loaded.value) setLast({ locale, value: loaded.value })
  const items = { ...loaded, value: loaded.value ?? (last?.locale === locale ? last?.value : undefined) }
  const wanted = useMemo(() => new Set(tab === 'favorites' ? favorites : Object.keys(marks).filter((id) => marks[id] === 'review')), [tab, favorites, marks])
  const list = (items.value ?? []).filter(({ id }) => wanted.has(id))

  return <div data-module="practice">
    <TopBar title={<span className="lg:hidden">복습</span>} />
    <div className="hidden lg:block"><PageTitle title="복습" /></div>
    {catalog.value && catalog.value.languages.length > 1 && <nav aria-label="언어" className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 lg:-mx-8 lg:px-8">
      {catalog.value.languages.map((entry) => <button key={entry.locale} type="button" onClick={() => setChosen(entry.locale)} aria-pressed={entry.locale === locale}
        className={cx('inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border-2 px-3.5 text-[15px] font-bold', entry.locale === locale ? 'border-ink bg-ink text-bg' : 'border-line text-ink-2')}>
        <LanguageFlag language={entry} size="sm" />{entry.name}</button>)}
    </nav>}
    <Segmented label="복습 목록" value={tab} onChange={setTab} options={[{ value: 'favorites', label: '즐겨찾기' }, { value: 'review', label: '모르는 항목' }]} />
    <div className="h-3" />
    {items.error ? <LoadError retry={items.retry} /> : !ready || !items.value || !language ? <Loading /> : !list.length
      ? <Empty icon={tab === 'favorites' ? <Star size={30} /> : <Target size={30} />}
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
        <StudyToolbar languageName={language.name} />
        <CardList>{list.map((item) => <StudyCard key={item.id} item={item} showMark />)}</CardList>
      </>}
  </div>
}
