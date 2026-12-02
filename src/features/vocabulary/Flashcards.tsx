import { ChevronLeft, ChevronRight, RotateCw } from 'lucide-react'
import { useRef, useState } from 'react'
import { AudioButton } from '../../components/learning/AudioButton.tsx'
import { FavoriteButton } from '../../components/learning/FavoriteButton.tsx'
import { Segmented } from '../../components/ui/Segmented.tsx'
import { asset } from '../../core/content/load.ts'
import { toTrack } from '../../core/content/tracks.ts'
import { progress } from '../../core/progress/store.ts'
import type { Mark } from '../../core/progress/store.ts'
import { useProgress } from '../../hooks/stores.ts'
import type { LessonItem } from '../../types/content.ts'

const MARKS: { value: Mark; label: string }[] = [{ value: 'new', label: '미학습' }, { value: 'review', label: '복습' }, { value: 'known', label: '암기' }]

export function Flashcards({ items }: { items: LessonItem[] }) {
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const { marks, ready } = useProgress()
  const start = useRef<number | undefined>(undefined)
  const safeIndex = Math.min(index, items.length - 1)
  const item = items[safeIndex]
  if (!item) return null
  const track = toTrack(item)
  const move = (delta: number) => {
    const next = safeIndex + delta
    if (next < 0 || next >= items.length) return
    setIndex(next)
    setFlipped(false)
  }
  const face = 'flip-face absolute inset-0 flex flex-col overflow-hidden rounded-[28px] bg-surface shadow-soft'

  return <section aria-label="단어 카드" aria-roledescription="플래시카드" className="mx-auto max-w-md">
    <div className="flip-scene relative">
      <button type="button" aria-label={flipped ? '원문 보기' : '뜻 보기'} onClick={() => setFlipped(!flipped)}
        onPointerDown={(event) => { start.current = event.clientX }}
        onPointerUp={(event) => {
          const from = start.current
          start.current = undefined
          if (from !== undefined && Math.abs(event.clientX - from) > 50) { event.preventDefault(); move(event.clientX < from ? 1 : -1) }
        }}
        onClickCapture={(event) => { if (event.defaultPrevented) event.stopPropagation() }}
        onKeyDown={(event) => { if (event.key === 'ArrowRight') move(1); if (event.key === 'ArrowLeft') move(-1) }}
        data-flipped={flipped} className="flip-card relative block mx-auto aspect-[4/5] max-h-[min(56dvh,560px)] w-full text-left">
        <div className={face} aria-hidden={flipped}>
          {item.image ? <img src={asset(item.image.path)} alt={item.image.alt} loading="lazy" decoding="async" className="min-h-0 w-full flex-[1.3] bg-surface-2 object-cover" />
            : <div className="flex-1" />}
          <div className="flex flex-1 flex-col items-center justify-center px-6 py-5 text-center">
            <p lang={item.locale} className="study-text text-[40px] leading-tight font-semibold">{item.text}</p>
            {item.pronunciation && <p className="mt-2 text-[15px] text-ink-3">{item.pronunciation}</p>}
          </div>
          {!item.image && <div className="flex-1" />}
        </div>
        <div className={`${face} flip-back items-center justify-center px-6 text-center`} aria-hidden={!flipped}>
          <p className="text-[34px] leading-tight font-bold tracking-tight">{item.translation}</p>
          <p lang={item.locale} className="study-text mt-3 text-lg text-ink-2">{item.text}</p>
          {item.note && <p className="mt-4 text-sm text-ink-3">{item.note}</p>}
        </div>
      </button>
      <span className="pointer-events-none absolute top-3 left-4 rounded-full bg-surface/85 px-2.5 py-1 text-xs font-medium text-ink-2 tabular-nums backdrop-blur">{safeIndex + 1} / {items.length}</span>
      <div className="absolute top-2 right-2 rounded-full bg-surface/85 backdrop-blur"><FavoriteButton id={item.id} text={item.text} /></div>
    </div>

    <div className="mt-5 flex items-center justify-center gap-4">
      <button type="button" onClick={() => move(-1)} disabled={safeIndex === 0} aria-label="이전 카드"
        className="grid size-12 place-items-center rounded-full text-ink-2 ring-1 ring-line hover:text-ink disabled:opacity-30"><ChevronLeft size={22} /></button>
      <AudioButton track={track} size="lg" className="bg-accent-soft !text-accent" />
      <button type="button" onClick={() => setFlipped(!flipped)} aria-label="카드 뒤집기"
        className="grid size-12 place-items-center rounded-full text-ink-2 ring-1 ring-line hover:text-ink"><RotateCw size={20} /></button>
      <button type="button" onClick={() => move(1)} disabled={safeIndex === items.length - 1} aria-label="다음 카드"
        className="grid size-12 place-items-center rounded-full text-ink-2 ring-1 ring-line hover:text-ink disabled:opacity-30"><ChevronRight size={22} /></button>
    </div>
    <div className="mt-5">
      <Segmented size="sm" label="학습 상태" value={marks[item.id] ?? 'new'} options={MARKS}
        onChange={(value) => { if (ready) progress.mark(item.id, value) }} />
    </div>
  </section>
}
