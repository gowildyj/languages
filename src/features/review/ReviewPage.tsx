import { useCallback, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../../components/layout/PageHeader.tsx'
import { ItemList, ItemRow } from '../../components/learning/ItemRow.tsx'
import { PlayAllButton } from '../../components/learning/PlayAllButton.tsx'
import { StudyToolbar } from '../../components/learning/StudyToolbar.tsx'
import { Segmented } from '../../components/ui/Segmented.tsx'
import { Empty, LoadError, Loading } from '../../components/ui/Status.tsx'
import { loadEverything } from '../../core/content/load.ts'
import { toTrack } from '../../core/content/tracks.ts'
import { useProgress } from '../../hooks/stores.ts'
import { useResource } from '../../hooks/useResource.ts'

type Tab = 'favorites' | 'review'

export function ReviewPage() {
  const { favorites, marks, ready } = useProgress()
  const [tab, setTab] = useState<Tab>('favorites')
  const loader = useCallback(() => loadEverything(), [])
  const all = useResource(ready ? 'all' : undefined, loader)
  const wanted = useMemo(() => new Set(tab === 'favorites' ? favorites : Object.keys(marks).filter((id) => marks[id] === 'review')), [tab, favorites, marks])
  const groups = (all.value ?? []).map(({ language, modules }) => ({
    language, items: modules.flatMap(({ collections }) => collections.flatMap(({ items }) => items)).filter(({ id }) => wanted.has(id)),
  })).filter(({ items }) => items.length)

  return <>
    <PageHeader title="복습" description="저장한 항목을 언어별로 모아 다시 들어요." />
    <div className="mb-2 max-w-xs">
      <Segmented label="복습 목록" value={tab} onChange={setTab} options={[{ value: 'favorites', label: '즐겨찾기' }, { value: 'review', label: '복습할 단어' }]} />
    </div>
    <StudyToolbar toggles={['original', 'translation']} />
    {all.error ? <LoadError retry={all.retry} /> : !ready || !all.value ? <Loading /> : !groups.length
      ? <Empty title={tab === 'favorites' ? '아직 즐겨찾기한 항목이 없어요' : '복습으로 표시한 단어가 없어요'}>
        {tab === 'favorites' ? '학습 화면에서 책갈피를 누르면 여기에 모입니다.' : '단어 카드에서 ‘복습’을 고르면 여기에 모입니다.'}
        <div className="mt-4"><Link to="/" className="inline-flex min-h-11 items-center rounded-full bg-ink px-5 font-semibold text-bg">학습하러 가기</Link></div>
      </Empty>
      : groups.map(({ language, items }) => <section key={language.locale} data-lang={language.locale} aria-labelledby={`review-${language.locale}`} className="mb-10">
        <div className="mb-3 flex min-h-11 items-center gap-3">
          <span aria-hidden lang={language.locale} className="study-text grid size-9 place-items-center rounded-xl bg-accent-soft font-semibold text-accent">{language.mark}</span>
          <h2 id={`review-${language.locale}`} className="flex-1 text-[17px] font-bold">{language.name}<span className="ml-2 text-sm font-medium text-ink-3">{items.length}</span></h2>
          <PlayAllButton variant="quiet" tracks={items.map((item) => toTrack(item))} queueId={`review/${tab}/${language.locale}`} />
        </div>
        <ItemList>{items.map((item) => <ItemRow key={item.id} item={item} track={toTrack(item)} />)}</ItemList>
      </section>)}
  </>
}
