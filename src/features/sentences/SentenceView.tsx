import { Search, X } from 'lucide-react'
import { useState } from 'react'
import { ItemList, ItemRow } from '../../components/learning/ItemRow.tsx'
import { PlayAllButton } from '../../components/learning/PlayAllButton.tsx'
import { Empty } from '../../components/ui/Status.tsx'
import { toTrack, toTracks } from '../../core/content/tracks.ts'
import type { LessonItem } from '../../types/content.ts'
import type { ModuleViewProps } from '../module/ModulePage.tsx'
import { SectionHeading } from '../module/ModulePage.tsx'

export const matches = (item: LessonItem, query: string) => !query ||
  [item.text, item.translation, item.pronunciation, item.note, ...(item.tags ?? [])].some((value) => value?.toLocaleLowerCase().includes(query))

export function SearchField({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  return <label className="mb-5 flex min-h-12 items-center gap-2.5 rounded-2xl bg-surface px-4 text-ink-3 shadow-soft focus-within:ring-2 focus-within:ring-accent">
    <Search size={18} />
    <input type="search" value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} aria-label={placeholder}
      className="min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-ink-3 [&::-webkit-search-cancel-button]:hidden" />
    {value && <button type="button" onClick={() => onChange('')} aria-label="검색어 지우기" className="-mr-2 grid size-10 place-items-center rounded-full hover:bg-surface-2"><X size={16} /></button>}
  </label>
}

export function SentenceView({ collections }: ModuleViewProps) {
  const [search, setSearch] = useState('')
  const query = search.trim().toLocaleLowerCase()
  const sections = collections.map((collection) => ({ collection, items: collection.items.filter((item) => matches(item, query)) }))
  const total = sections.reduce((sum, { items }) => sum + items.length, 0)
  return <>
    <SearchField value={search} onChange={setSearch} placeholder="문장이나 뜻으로 검색" />
    {!total && <Empty title="찾는 문장이 없어요">다른 단어로 검색해 보세요.</Empty>}
    {sections.filter(({ items }) => items.length).map(({ collection, items }) => <section key={collection.id} aria-labelledby={collection.id}>
      <SectionHeading id={collection.id} title={collection.title} count={items.length}
        action={collections.length > 1 && <PlayAllButton variant="quiet" label="이 묶음 듣기" tracks={toTracks(items)} queueId={`${collection.id}:${query}`} />} />
      {collection.intro && <p className="mb-3 text-[15px] text-ink-2">{collection.intro}</p>}
      <ItemList>{items.map((item) => <ItemRow key={item.id} item={item} track={toTrack(item)} />)}</ItemList>
    </section>)}
  </>
}
