import { Lightbulb } from 'lucide-react'
import { ItemList, ItemRow } from '../../components/learning/ItemRow.tsx'
import { PlayAllButton } from '../../components/learning/PlayAllButton.tsx'
import { toTrack } from '../../core/content/tracks.ts'
import type { ModuleViewProps } from '../module/ModulePage.tsx'

export function GrammarView({ collections }: ModuleViewProps) {
  return <div className="space-y-12 pt-2">{collections.map((collection, index) => <article key={collection.id} aria-labelledby={collection.id}>
    <p className="text-sm font-extrabold text-mod">레슨 {index + 1}</p>
    <h2 id={collection.id} className="mt-1 text-[22px] leading-snug font-extrabold tracking-tight">{collection.title}</h2>
    {collection.intro && <p className="mt-3 text-base leading-[1.75] text-ink-2">{collection.intro}</p>}
    {collection.points && <div className="mt-4 rounded-[20px] bg-mod-soft p-5">
      <p className="mb-2 flex items-center gap-2 text-sm font-extrabold text-mod"><Lightbulb size={17} strokeWidth={2.4} />핵심 정리</p>
      <ul className="space-y-1.5">
        {collection.points.map((point) => <li key={point} className="flex gap-2.5 text-[15px] leading-relaxed font-medium"><span aria-hidden className="mt-[0.6em] size-1.5 shrink-0 rounded-full bg-mod" />{point}</li>)}
      </ul>
    </div>}
    <div className="mt-6 mb-3 flex items-center justify-between">
      <h3 className="text-base font-extrabold">예문</h3>
      <PlayAllButton variant="link" label="예문 듣기" tracks={collection.items.map((item) => toTrack(item))} queueId={collection.id} />
    </div>
    <ItemList>{collection.items.map((item) => <ItemRow key={item.id} item={item} track={toTrack(item)} />)}</ItemList>
  </article>)}</div>
}
