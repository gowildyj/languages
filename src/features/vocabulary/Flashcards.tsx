import { Check, ChevronLeft, ChevronRight, RotateCcw, RotateCw } from 'lucide-react'
import { useRef, useState } from 'react'
import { AudioButton } from '../../components/learning/AudioButton.tsx'
import { FavoriteButton } from '../../components/learning/FavoriteButton.tsx'
import { ProgressBar } from '../../components/ui/Status.tsx'
import { asset } from '../../core/content/load.ts'
import { toTrack } from '../../core/content/tracks.ts'
import { progress } from '../../core/progress/store.ts'
import type { Mark } from '../../core/progress/store.ts'
import { useProgress } from '../../hooks/stores.ts'
import type { LessonItem } from '../../types/content.ts'

/** Flip cards: see the word (and picture), flip for the meaning, then rate it to move on. */
export function Flashcards({ items }: { items: LessonItem[] }) {
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const { marks } = useProgress()
  const start = useRef<number | undefined>(undefined)
  const finished = index >= items.length
  const go = (next: number) => { setIndex(Math.max(0, Math.min(items.length, next))); setFlipped(false) }
  const rate = (id: string, value: Mark) => { progress.mark(id, value); go(index + 1) }

  if (finished) {
    const known = items.filter((item) => marks[item.id] === 'known').length
    const review = items.filter((item) => marks[item.id] === 'review').length
    return <section className="card animate-pop flex flex-col items-center px-6 py-10 text-center">
      <span className="grid size-16 place-items-center rounded-full bg-success text-white"><Check size={34} strokeWidth={3} /></span>
      <p className="mt-4 text-2xl font-extrabold">카드를 모두 봤어요</p>
      <p className="mt-1 text-ink-2">알아요 <b className="text-success">{known}</b> · 다시 볼게요 <b className="text-danger">{review}</b></p>
      <button type="button" onClick={() => go(0)} className="btn btn-primary mt-7 w-full max-w-xs"><RotateCcw size={18} />처음부터 다시</button>
    </section>
  }

  const item = items[index]
  const track = toTrack(item)
  const face = 'flip-face absolute inset-0 flex flex-col overflow-hidden rounded-[28px] border-2 border-b-[6px] border-line bg-surface'

  return <section aria-label="단어 카드" className="mx-auto max-w-md">
    <div className="mb-4 flex items-center gap-3">
      <ProgressBar value={index / items.length} label="카드 진행" className="flex-1" tone="bg-mod" />
      <span className="text-sm font-bold text-ink-2 tabular-nums">{index + 1} / {items.length}</span>
    </div>
    <div className="flip-scene relative">
      <button type="button" aria-label={flipped ? '단어 보기' : '뜻 보기'} onClick={() => setFlipped(!flipped)}
        onPointerDown={(event) => { start.current = event.clientX }}
        onPointerUp={(event) => {
          const from = start.current
          start.current = undefined
          if (from !== undefined && Math.abs(event.clientX - from) > 50) { event.preventDefault(); go(index + (event.clientX < from ? 1 : -1)) }
        }}
        onClickCapture={(event) => { if (event.defaultPrevented) event.stopPropagation() }}
        onKeyDown={(event) => { if (event.key === 'ArrowRight') go(index + 1); if (event.key === 'ArrowLeft') go(index - 1) }}
        data-flipped={flipped} className="flip-card relative block h-[min(46dvh,440px)] w-full text-left">
        <div className={face} aria-hidden={flipped}>
          {item.image && <img src={asset(item.image.path)} alt={item.image.alt} loading="lazy" decoding="async" className="min-h-0 w-full flex-[1.2] bg-bg-2 object-cover" />}
          <div className="flex flex-1 flex-col items-center justify-center px-6 py-4 text-center">
            <p lang={item.locale} className="study-text text-[40px] leading-tight font-extrabold">{item.text}</p>
            {item.pronunciation && <p className="mt-1.5 text-base font-medium text-ink-3">{item.pronunciation}</p>}
            <p className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-ink-3"><RotateCw size={15} />눌러서 뜻 보기</p>
          </div>
        </div>
        <div className={`${face} flip-back items-center justify-center bg-mod-soft px-6 text-center`} aria-hidden={!flipped}>
          <p className="text-[36px] leading-tight font-extrabold">{item.translation}</p>
          <p lang={item.locale} className="study-text mt-3 text-xl font-semibold text-ink-2">{item.text}</p>
          {item.note && <p className="mt-4 text-sm text-ink-3">{item.note}</p>}
        </div>
      </button>
      <div className="absolute top-3 left-3"><AudioButton track={track} /></div>
      <div className="absolute top-3 right-3 rounded-full bg-surface"><FavoriteButton id={item.id} text={item.text} /></div>
    </div>

    <div className="mt-5 grid grid-cols-2 gap-3">
      <button type="button" onClick={() => rate(item.id, 'review')} className="btn btn-ghost !text-danger">다시 볼게요</button>
      <button type="button" onClick={() => rate(item.id, 'known')} className="btn btn-success">알아요</button>
    </div>
    <div className="mt-3 flex items-center justify-between">
      <button type="button" onClick={() => go(index - 1)} disabled={index === 0} className="inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-sm font-bold text-ink-2 hover:bg-bg-2 disabled:opacity-30"><ChevronLeft size={18} />이전</button>
      <span className="text-sm font-semibold text-ink-3">{marks[item.id] === 'known' ? '알아요로 표시됨' : marks[item.id] === 'review' ? '복습 목록에 있음' : ''}</span>
      <button type="button" onClick={() => go(index + 1)} className="inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-sm font-bold text-ink-2 hover:bg-bg-2">건너뛰기<ChevronRight size={18} /></button>
    </div>
  </section>
}
