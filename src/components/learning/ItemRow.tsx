import { useState } from 'react'
import type { Track } from '../../core/audio/engine.ts'
import type { LessonItem } from '../../types/content.ts'
import { useView } from '../../hooks/stores.ts'
import { AudioButton, PlayableText } from './AudioButton.tsx'
import { FavoriteButton } from './FavoriteButton.tsx'

/** Hidden translation placeholder — reveals only this row when tapped. */
export function Translation({ item, className = '' }: { item: LessonItem; className?: string }) {
  const { translation } = useView()
  const [revealed, setRevealed] = useState(false)
  if (translation || revealed) return <p lang="ko" className={className}>{item.translation}</p>
  return <button type="button" onClick={() => setRevealed(true)} className="-my-1 min-h-9 rounded-lg text-left text-[15px] text-ink-3 underline decoration-dotted underline-offset-4 hover:text-ink-2">뜻 보기</button>
}

export function OriginalText({ item, track, className }: { item: LessonItem; track: Track; className: string }) {
  const { original } = useView()
  return <PlayableText track={track} lang={item.locale} className={className}>
    {original ? item.text : <span aria-hidden className="inline-flex h-[1.1em] items-center gap-1.5 align-middle">
      {[0, 1, 2].map((key) => <span key={key} className="h-[0.5em] w-[2.2em] rounded-full bg-surface-2" />)}
    </span>}
  </PlayableText>
}

/** A list row: original, pronunciation (optional), Korean meaning, speaker and favourite — nothing else. */
export function ItemRow({ item, track, favorite = true, leading }: { item: LessonItem; track: Track; favorite?: boolean; leading?: React.ReactNode }) {
  const view = useView()
  return <li className="flex items-start gap-1 py-3.5 pr-1.5 pl-5">
    {leading}
    <div className="min-w-0 flex-1 py-1">
      <OriginalText item={item} track={track} className="text-[20px] leading-snug font-medium lg:text-[22px]" />
      {view.pronunciation && view.original && item.pronunciation && <p className="mt-0.5 text-sm text-ink-3">{item.pronunciation}</p>}
      <div className="mt-1 text-[15px] leading-relaxed text-ink-2"><Translation item={item} /></div>
      {item.note && view.translation && <p className="mt-1 text-sm text-ink-3">{item.note}</p>}
    </div>
    <div className="flex items-center">
      <AudioButton track={track} />
      {favorite && <FavoriteButton id={item.id} text={item.text} />}
    </div>
  </li>
}

export function ItemList({ children }: { children: React.ReactNode }) {
  return <ul className="divide-y divide-line overflow-hidden rounded-3xl bg-surface shadow-soft">{children}</ul>
}
