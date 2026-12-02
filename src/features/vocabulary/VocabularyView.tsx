import { useState } from 'react'
import { ItemList, ItemRow } from '../../components/learning/ItemRow.tsx'
import { asset } from '../../core/content/load.ts'
import { toTrack } from '../../core/content/tracks.ts'
import { useView } from '../../hooks/stores.ts'
import type { ModuleViewProps } from '../module/ModulePage.tsx'
import { SectionHeading } from '../module/ModulePage.tsx'
import { matches, NoResults, SearchField } from '../sentences/SentenceView.tsx'
import { Flashcards } from './Flashcards.tsx'

export function VocabularyView({ collections }: ModuleViewProps) {
  const { cards } = useView()
  const [search, setSearch] = useState('')
  const query = search.trim().toLocaleLowerCase()
  const items = collections.flatMap((collection) => collection.items).filter((item) => matches(item, query))
  if (cards) return items.length ? <Flashcards items={collections.flatMap((collection) => collection.items)} /> : <NoResults />
  return <>
    <SearchField value={search} onChange={setSearch} placeholder="단어나 뜻으로 검색" />
    {!items.length ? <NoResults /> : collections.map((collection) => {
      const visible = collection.items.filter((item) => matches(item, query))
      return visible.length > 0 && <section key={collection.id} aria-labelledby={collection.id}>
        <SectionHeading id={collection.id} title={collection.title} count={visible.length} />
        <ItemList>{visible.map((item) => <ItemRow key={item.id} item={item} track={toTrack(item)}
          trailing={item.image && <img src={asset(item.image.path)} alt="" loading="lazy" decoding="async" className="size-14 shrink-0 rounded-2xl bg-bg-2 object-cover" />} />)}
        </ItemList>
      </section>
    })}
  </>
}
