import { Star, Target } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageTitle, TopBar } from '../../components/layout/TopBar.tsx'
import { ItemList, ItemRow } from '../../components/learning/ItemRow.tsx'
import { PlayAllButton } from '../../components/learning/PlayAllButton.tsx'
import { StudyToolbar } from '../../components/learning/StudyToolbar.tsx'
import { LanguageBadge } from '../../components/ui/LanguageBadge.tsx'
import { Segmented } from '../../components/ui/Segmented.tsx'
import { Empty, LoadError, Loading } from '../../components/ui/Status.tsx'
import { loadEverything } from '../../core/content/load.ts'
import { toTrack } from '../../core/content/tracks.ts'
import { usePrefs, useProgress } from '../../hooks/stores.ts'
import { useResource } from '../../hooks/useResource.ts'

type Tab = 'favorites' | 'review'

export function ReviewPage() {
  const { favorites, marks, ready } = useProgress()
  const { language } = usePrefs()
  const [tab, setTab] = useState<Tab>('favorites')
  const loader = useCallback(() => loadEverything(), [])
  const all = useResource(ready ? 'all' : undefined, loader)
  const wanted = useMemo(() => new Set(tab === 'favorites' ? favorites : Object.keys(marks).filter((id) => marks[id] === 'review')), [tab, favorites, marks])
  const groups = (all.value ?? []).map(({ language, modules }) => ({
    language, items: modules.flatMap(({ collections }) => collections.flatMap(({ items }) => items)).filter(({ id }) => wanted.has(id)),
  })).filter(({ items }) => items.length)

  return <div data-module="practice">
    <TopBar title={<span className="lg:hidden">복습</span>} />
    <div className="hidden lg:block"><PageTitle title="복습" /></div>
    {language && <Link to={`/practice/${language}`} className="press mb-5 flex items-center gap-4 p-4">
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-mod text-white"><Target size={24} strokeWidth={2.3} /></span>
      <span className="min-w-0 flex-1"><span className="block text-[17px] font-extrabold">듣기 퀴즈 시작</span><span className="block text-sm text-ink-2">틀린 항목은 자동으로 복습 목록에 담겨요</span></span>
    </Link>}
    <Segmented label="복습 목록" value={tab} onChange={setTab} options={[{ value: 'favorites', label: '즐겨찾기' }, { value: 'review', label: '다시 볼 항목' }]} />
    <div className="h-3" />
    {groups.length > 0 && <StudyToolbar toggles={['original', 'translation']} />}
    {all.error ? <LoadError retry={all.retry} /> : !ready || !all.value ? <Loading /> : !groups.length
      ? <Empty icon={tab === 'favorites' ? <Star size={30} /> : <Target size={30} />}
        title={tab === 'favorites' ? '즐겨찾기가 비어 있어요' : '다시 볼 항목이 없어요'}
        action={<Link to={language ? `/learn/${language}` : '/languages'} className="btn btn-primary">학습하러 가기</Link>}>
        {tab === 'favorites' ? '학습 중에 별을 누르면 여기에 모여요.' : '단어 카드에서 ‘다시 볼게요’를 누르거나 퀴즈에서 틀리면 여기에 모여요.'}
      </Empty>
      : groups.map(({ language, items }) => <section key={language.locale} aria-labelledby={`review-${language.locale}`} className="mb-10">
        <div className="mb-3 flex min-h-11 items-center gap-3">
          <LanguageBadge language={language} size="sm" />
          <h2 id={`review-${language.locale}`} className="flex-1 text-lg font-extrabold">{language.name}<span className="ml-2 text-[15px] text-ink-3">{items.length}</span></h2>
          <PlayAllButton variant="link" tracks={items.map((item) => toTrack(item))} queueId={`review/${tab}/${language.locale}`} />
        </div>
        <ItemList>{items.map((item) => <ItemRow key={item.id} item={item} track={toTrack(item)} />)}</ItemList>
      </section>)}
  </div>
}
