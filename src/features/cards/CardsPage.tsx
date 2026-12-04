import { Check, ChevronLeft, ChevronRight, CircleCheck, CircleX, Layers, Pause, Play, RotateCcw, Sparkles, Star } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { FocusFooter, FocusFrame } from '../../components/layout/FocusFrame.tsx'
import { useTrackState } from '../../components/learning/AudioButton.tsx'
import { ExampleLine, playableProps } from '../../components/learning/StudyCard.tsx'
import { FavoriteButton } from '../../components/learning/FavoriteButton.tsx'
import { GenderMarks } from '../../components/learning/GenderMarks.tsx'
import { Segmented } from '../../components/ui/Segmented.tsx'
import { LoadError, Loading, ProgressBar } from '../../components/ui/Status.tsx'
import { Switch } from '../../components/ui/Switch.tsx'
import { cx } from '../../components/ui/cx.ts'
import { audio } from '../../core/audio/browser.ts'
import { asset } from '../../core/content/load.ts'
import { toTrack } from '../../core/content/tracks.ts'
import { progress } from '../../core/progress/store.ts'
import type { Mark } from '../../core/progress/store.ts'
import { settingsStore } from '../../core/storage/settings.ts'
import { usePlayback, useProgress, useView } from '../../hooks/stores.ts'
import { useLanguage, useUnit } from '../../hooks/useLanguage.ts'
import { REVIEW_TITLES, isReviewKind, useReviewItems } from '../../hooks/useReview.ts'
import type { LessonItem } from '../../types/content.ts'
import { unitLabel } from '../module/meta.ts'

type Filter = 'favorites' | 'new' | 'review' | 'known'
/** Same words as the rating buttons (몰라요 / 알아요), so the filter reads naturally. */
const FILTERS: { value: Filter; label: string; Icon: typeof Star; tone: string }[] = [
  { value: 'favorites', label: '즐겨찾기', Icon: Star, tone: 'text-[#f5a300]' },
  { value: 'new', label: '새 카드', Icon: Sparkles, tone: 'text-primary' },
  { value: 'review', label: '몰라요', Icon: CircleX, tone: 'text-danger' },
  { value: 'known', label: '알아요', Icon: CircleCheck, tone: 'text-success' },
]
type Setup = { filters: Filter[]; count: number; front: 'original' | 'meaning'; shuffle: boolean }

function shuffle<T>(list: T[]) {
  const copy = [...list]
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1))
    ;[copy[index], copy[swap]] = [copy[swap], copy[index]]
  }
  return copy
}

export function CardsPage() {
  const { locale: param, module: type, unit: unitId } = useParams()
  const navigate = useNavigate()
  const { config, invalid } = useLanguage(param)
  // Either one unit, or the learner's review list (/cards/<locale>/review/<favorites|review|both>).
  const reviewKind = type === 'review' && isReviewKind(unitId) ? unitId : undefined
  const { unit, collection } = useUnit(config.value, reviewKind ? undefined : type, reviewKind ? undefined : unitId)
  const review = useReviewItems(reviewKind ? param : undefined, reviewKind)
  const source = reviewKind
    ? { items: review.value?.items, title: REVIEW_TITLES[reviewKind], error: review.error, retry: review.retry }
    : { items: collection.value?.items, title: unit && unitLabel(unit), error: collection.error, retry: collection.retry }
  const { favorites, marks } = useProgress()
  const [setup, setSetup] = useState<Setup>({ filters: [], count: 20, front: 'original', shuffle: true })
  const [deck, setDeck] = useState<LessonItem[]>()
  const [index, setIndex] = useState(0)
  const [results, setResults] = useState<Record<string, Mark>>({})
  const close = reviewKind ? '/review' : `/learn/${param}/${type}/${unitId}`
  const playback = usePlayback()
  const queueId = `cards:${unitId}`
  const autoplay = playback.mode === 'queue' && playback.queueId === queueId
  // While auto-playing, the audio queue drives which card is shown.
  // Cards fully heard in auto mode stay revealed — including the last one after the queue ends.
  const [heard, setHeard] = useState<string[]>([])
  useEffect(() => {
    let current: string | undefined
    return audio.subscribe(() => {
      const snapshot = audio.snapshot()
      const mine = snapshot.mode === 'queue' && snapshot.queueId === queueId
      const finished = current && (!mine || snapshot.track?.id !== current)
      if (finished) {
        const id = current!
        setHeard((list) => list.includes(id) ? list : [...list, id])
      }
      current = mine && snapshot.phase !== 'idle' ? snapshot.track?.id : undefined
      if (mine) setIndex(snapshot.index)
    })
  }, [queueId])

  if (invalid) return <Navigate replace to="/languages" />
  if (!reviewKind && config.value && !unit) return <Navigate replace to={`/learn/${param}`} />
  if (source.error) return <FocusFrame close={close}><LoadError retry={source.retry} /></FocusFrame>
  if (!source.items) return <FocusFrame close={close}><Loading /></FocusFrame>

  const items = source.items
  const statusOf = (item: LessonItem): Mark => marks[item.id] ?? 'new'
  const matches = (item: LessonItem) => !setup.filters.length || setup.filters.some((filter) =>
    filter === 'favorites' ? favorites.includes(item.id) : statusOf(item) === filter)
  const available = items.filter(matches)
  const begin = (source = available) => {
    const ordered = setup.shuffle ? shuffle(source) : source
    setDeck(ordered.slice(0, setup.count || ordered.length))
    setIndex(0)
    setResults({})
    setHeard([])
  }

  if (!deck) {
    const toggle = (filter: Filter) => setSetup({ ...setup, filters: setup.filters.includes(filter) ? setup.filters.filter((value) => value !== filter) : [...setup.filters, filter] })
    const countOf = (filter: Filter) => items.filter((item) => filter === 'favorites' ? favorites.includes(item.id) : statusOf(item) === filter).length
    const size = Math.min(setup.count || available.length, available.length)
    return <FocusFrame close={close}>
      <div data-module={reviewKind ? 'practice' : type} className="flex-1 space-y-7 pt-2">
        <div><p className="text-sm font-bold text-mod-ink">카드 보기</p><h1 className="text-[26px] font-extrabold">{source.title}</h1></div>
        <section className="space-y-2.5">
          <h2 className="text-[15px] font-bold">어떤 카드를 볼까요?</h2>
          <div className="grid grid-cols-5 gap-1.5">
            {[{ value: 'all' as const, label: '전체', Icon: Layers, tone: 'text-ink-2', count: items.length, on: !setup.filters.length },
              ...FILTERS.map((filter) => ({ ...filter, count: countOf(filter.value), on: setup.filters.includes(filter.value) }))].map(({ value, label, Icon, tone, count, on }) =>
              <button key={value} type="button" aria-pressed={on} aria-label={`${label} ${count}장`}
                onClick={() => value === 'all' ? setSetup({ ...setup, filters: [] }) : toggle(value)}
                className={cx('press flex min-h-[78px] flex-col items-center justify-center gap-1 rounded-2xl px-1 py-2', on && '!border-primary !bg-primary-soft')}>
                <Icon size={20} strokeWidth={2.3} className={tone} fill={value === 'favorites' && on ? 'currentColor' : 'none'} />
                <span className={cx('text-[13px] leading-none font-bold whitespace-nowrap', on ? 'text-primary' : 'text-ink')}>{label}</span>
                <span className="text-xs font-semibold text-ink-3 tabular-nums">{count}</span>
              </button>)}
          </div>
          <p className="text-sm text-ink-3">여러 개를 함께 고를 수 있어요.</p>
        </section>
        <section className="space-y-2.5">
          <h2 className="text-[15px] font-bold">카드 수</h2>
          <Segmented label="카드 수" value={setup.count} onChange={(count) => setSetup({ ...setup, count })}
            options={[{ value: 10, label: '10장' }, { value: 20, label: '20장' }, { value: 0, label: '모두' }]} />
        </section>
        <section className="space-y-2.5">
          <h2 className="text-[15px] font-bold">먼저 보여 줄 면</h2>
          <Segmented label="먼저 보여 줄 면" value={setup.front} onChange={(front) => setSetup({ ...setup, front })}
            options={[{ value: 'original', label: '원문 먼저' }, { value: 'meaning', label: '뜻 먼저' }]} />
        </section>
        <Switch label="순서 섞기" checked={setup.shuffle} onChange={(value) => setSetup({ ...setup, shuffle: value })} />
      </div>
      <FocusFooter>
        <button type="button" disabled={!available.length} onClick={() => begin()} className="btn btn-primary w-full">
          {available.length ? `${size}장 시작하기` : '조건에 맞는 카드가 없어요'}</button>
      </FocusFooter>
    </FocusFrame>
  }

  if (index >= deck.length) {
    const unknown = deck.filter((item) => results[item.id] === 'review')
    const known = deck.filter((item) => results[item.id] === 'known').length
    return <FocusFrame close={close}>
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <span className="grid size-20 place-items-center rounded-full bg-success text-on-color"><Check size={44} strokeWidth={3} /></span>
        <h1 className="mt-5 text-[26px] font-extrabold">카드를 모두 봤어요</h1>
        <p className="mt-2 text-[17px] text-ink-2">알아요 <b className="text-success">{known}</b> · 몰라요 <b className="text-danger">{unknown.length}</b></p>
      </div>
      <FocusFooter>
        <div className="grid gap-3">
          {unknown.length > 0 && <button type="button" onClick={() => begin(unknown)} className="btn btn-primary"><RotateCcw size={18} />모르는 카드 {unknown.length}장 다시</button>}
          <button type="button" onClick={() => begin()} className="btn btn-ghost">처음부터 다시</button>
          <button type="button" onClick={() => navigate(close)} className="btn btn-ghost">단원으로 돌아가기</button>
        </div>
      </FocusFooter>
    </FocusFrame>
  }

  const item = deck[index]
  const go = (target: number) => {
    if (autoplay && target >= 0 && target < deck.length) return audio.jump(target)
    audio.stop()
    setIndex(Math.max(0, target))
  }
  const rate = (mark: Mark) => {
    progress.mark(item.id, mark)
    setResults({ ...results, [item.id]: mark })
    go(index + 1)
  }
  const toggleAuto = () => {
    if (autoplay) return audio.stop()
    audio.playQueue(deck.map((entry) => toTrack(entry)), { ...settingsStore.get(), loop: false }, queueId, index, { ordered: true })
  }
  // In auto mode the answer appears once the card has been heard (after the first utterance or during the meaning).
  const autoReveal = heard.includes(item.id) ||
    (autoplay && playback.track?.id === item.id && (playback.part !== 'original' || playback.repetition > 1 || playback.phase === 'waiting'))
  return <FocusFrame fixed close={close} top={<>
    <ProgressBar value={(index + 1) / deck.length} label="카드 진행" tone="bg-success" className="flex-1" />
    <span className="text-sm font-bold text-ink-2 tabular-nums">{index + 1}/{deck.length}</span>
    <button type="button" onClick={toggleAuto} aria-pressed={autoplay} aria-label={autoplay ? '자동 재생 멈추기' : '자동 재생'}
      className={cx('inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-bold', autoplay ? 'bg-primary text-on-color' : 'bg-primary-soft text-primary')}>
      {autoplay ? <Pause size={15} fill="currentColor" strokeWidth={0} /> : <Play size={15} fill="currentColor" strokeWidth={0} />}자동
    </button>
  </>}>
    <Flashcard key={item.id} item={item} front={setup.front} forceReveal={autoReveal} />
    <FocusFooter>
      <div className="grid grid-cols-2 gap-3">
        <button type="button" onClick={() => rate('review')} className="btn btn-ghost !text-danger">몰라요</button>
        <button type="button" onClick={() => rate('known')} className="btn btn-success">알아요</button>
      </div>
      <div className="mt-2 flex justify-between">
        <button type="button" disabled={index === 0} onClick={() => go(index - 1)} className="inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-sm font-bold text-ink-2 hover:bg-bg-2 disabled:opacity-30"><ChevronLeft size={18} />이전</button>
        <button type="button" onClick={() => go(index + 1)} className="inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-sm font-bold text-ink-2 hover:bg-bg-2">다음<ChevronRight size={18} /></button>
      </div>
    </FocusFooter>
  </FocusFrame>
}

/**
 * One card: image on top, then the front side and a grey cover over the other side. Tapping the
 * card plays it; tapping the cover reveals the answer (and examples). All parts are always laid
 * out, only hidden, so nothing shifts when revealed.
 */
function Flashcard({ item, front, forceReveal }: { item: LessonItem; front: 'original' | 'meaning'; forceReveal: boolean }) {
  const [revealedByTap, setRevealed] = useState(false)
  const revealed = revealedByTap || forceReveal
  const view = useView()
  const track = toTrack(item)
  const state = useTrackState(item.id)
  const playing = state === 'active' || state === 'paused'
  const original = <div lang={item.locale} className="study-text">
    <p className={cx('text-[clamp(24px,7vw,36px)] leading-tight font-extrabold transition-colors', playing && 'text-primary')}>{item.text}<GenderMarks item={item} className="size-2.5" /></p>
    {view.pronunciation && item.pronunciation && <p className="mt-1 text-base font-medium text-ink-3">{item.pronunciation}</p>}
  </div>
  const meaning = <p className="text-[clamp(20px,5.5vw,28px)] leading-snug font-bold">{item.translation}</p>
  const back = front === 'original' ? meaning : original
  const reveal = (event: React.SyntheticEvent) => {
    event.stopPropagation()
    if (!revealedByTap) progress.recordStudy(item.id)
    setRevealed(!revealedByTap)
  }
  return <div className="card relative flex min-h-0 flex-1 flex-col overflow-hidden">
    {/* Fixed frame: 4:3, at most 40% of the screen height, centre-cropped (see docs/images.md). */}
    {item.image && <img src={asset(item.image.path)} alt={item.image.alt} className="aspect-[4/3] max-h-[40dvh] w-full shrink-0 bg-bg-2 object-cover object-center" />}
    <div {...playableProps(track)} className="flex min-h-0 flex-1 cursor-pointer flex-col items-center justify-center gap-4 overflow-hidden px-5 py-5 text-center">
      {front === 'original' ? original : meaning}
      <div role="button" tabIndex={0} onClick={reveal} aria-label={revealed ? '답 가리기' : '답 보기'}
        onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); reveal(event) } }}
        className={cx('min-w-[60%] rounded-xl px-3 py-1', !revealed && 'concealed')}>
        <div aria-hidden={!revealed}>{back}</div>
      </div>
      {item.examples?.length ? <div className={cx('w-full text-left', !revealed && 'invisible')} onClick={(event) => event.stopPropagation()}>
        <ExampleLine item={item} index={0} />
      </div> : null}
    </div>
    <div className="absolute top-2 right-2 rounded-full bg-surface"><FavoriteButton id={item.id} text={item.text} /></div>
  </div>
}
