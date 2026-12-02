import { ItemList, ItemRow } from '../../components/learning/ItemRow.tsx'
import { PlayAllButton } from '../../components/learning/PlayAllButton.tsx'
import { toTrack } from '../../core/content/tracks.ts'
import type { ModuleViewProps } from '../module/ModulePage.tsx'

export function GrammarView({ collections }: ModuleViewProps) {
  return <div className="space-y-12">{collections.map((collection) => <article key={collection.id} aria-labelledby={collection.id}>
    <h2 id={collection.id} lang="ko" className="text-[22px] leading-snug font-bold tracking-tight">{collection.title}</h2>
    {collection.intro && <p className="mt-3 text-[16px] leading-[1.75] text-ink-2">{collection.intro}</p>}
    {collection.points && <ul className="mt-4 space-y-1.5 rounded-2xl bg-accent-soft px-5 py-4">
      {collection.points.map((point) => <li key={point} className="flex gap-2.5 text-[15px] leading-relaxed"><span aria-hidden className="mt-[0.6em] size-1.5 shrink-0 rounded-full bg-accent" />{point}</li>)}
    </ul>}
    <div className="mt-6 mb-3 flex items-center justify-between">
      <h3 className="text-sm font-semibold text-ink-2">예문</h3>
      <PlayAllButton variant="quiet" label="예문 듣기" tracks={collection.items.map((item) => toTrack(item))} queueId={collection.id} />
    </div>
    <ItemList>{collection.items.map((item) => <ItemRow key={item.id} item={item} track={toTrack(item)} />)}</ItemList>
  </article>)}</div>
}
