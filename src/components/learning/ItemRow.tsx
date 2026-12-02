import { useState } from 'react'
import type { Track } from '../../core/audio/engine.ts'
import type { LessonItem } from '../../types/content.ts'
import { useView } from '../../hooks/stores.ts'
import { AudioButton, PlayableText } from './AudioButton.tsx'
import { FavoriteButton } from './FavoriteButton.tsx'

/** Translation, or a tap-to-reveal placeholder for this row only when meanings are hidden. */
export function Translation({ item, className = '' }: { item: LessonItem; className?: string }) {
  const { translation } = useView()
  const [revealed, setRevealed] = useState(false)
  if (translation || revealed) return <p lang="ko" className={className}>{item.translation}</p>
  return <button type="button" onClick={() => setRevealed(true)}
    className="-my-0.5 inline-flex min-h-8 items-center rounded-lg bg-bg-2 px-2.5 text-sm font-semibold text-ink-3 hover:text-ink-2">뜻 보기</button>
}

export function OriginalText({ item, track, className }: { item: LessonItem; track: Track; className: string }) {
  const { original } = useView()
  return <PlayableText track={track} lang={item.locale} className={className}>
    {original ? item.text : <span aria-hidden className="inline-flex h-[1.2em] items-center gap-1.5 align-middle">
      {[0, 1, 2].map((key) => <span key={key} className="h-[0.55em] w-[2em] rounded-full bg-bg-2" />)}
    </span>}
  </PlayableText>
}

/** A list row: original, optional pronunciation, Korean meaning, speaker and favourite — nothing else. */
export function ItemRow({ item, track, favorite = true, trailing }: { item: LessonItem; track: Track; favorite?: boolean; trailing?: React.ReactNode }) {
  const view = useView()
  return <li className="flex items-center gap-3 py-3.5 pr-2 pl-4">
    <AudioButton track={track} />
    <div className="min-w-0 flex-1 py-0.5">
      <OriginalText item={item} track={track} className="text-[19px] leading-snug font-semibold" />
      {view.original && view.pronunciation && item.pronunciation && <p className="mt-0.5 text-sm text-ink-3">{item.pronunciation}</p>}
      <div className="mt-0.5 text-[15px] leading-relaxed text-ink-2"><Translation item={item} /></div>
      {item.note && view.translation && <p className="mt-1 text-[13px] text-ink-3">{item.note}</p>}
    </div>
    {trailing}
    {favorite && <FavoriteButton id={item.id} text={item.text} />}
  </li>
}

export function ItemList({ children }: { children: React.ReactNode }) {
  return <ul className="card divide-y divide-line overflow-hidden">{children}</ul>
}
