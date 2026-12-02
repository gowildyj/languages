import { useState } from 'react'
import { ItemList, ItemRow } from '../../components/learning/ItemRow.tsx'
import { Empty } from '../../components/ui/Status.tsx'
import { asset } from '../../core/content/load.ts'
import { toTrack } from '../../core/content/tracks.ts'
import { useView } from '../../hooks/stores.ts'
import type { ModuleViewProps } from '../module/ModulePage.tsx'
import { SectionHeading } from '../module/ModulePage.tsx'
import { matches, SearchField } from '../sentences/SentenceView.tsx'
import { Flashcards } from './Flashcards.tsx'

export function VocabularyView({ collections }: ModuleViewProps) {
  const { cards } = useView()
  const [search, setSearch] = useState('')
  const query = search.trim().toLocaleLowerCase()
  const items = collections.flatMap((collection) => collection.items).filter((item) => matches(item, query))
  return <>
    <SearchField value={search} onChange={setSearch} placeholder="단어나 뜻으로 검색" />
    {!items.length ? <Empty title="찾는 단어가 없어요">다른 단어로 검색해 보세요.</Empty>
      : cards ? <Flashcards key={query} items={items} /> : collections.map((collection) => {
        const visible = collection.items.filter((item) => matches(item, query))
        return visible.length > 0 && <section key={collection.id} aria-labelledby={collection.id}>
          {collections.length > 1 && <SectionHeading id={collection.id} title={collection.title} count={visible.length} />}
          <ItemList>{visible.map((item) => <ItemRow key={item.id} item={item} track={toTrack(item)}
            leading={<span className="mt-1 mr-3 size-12 shrink-0 overflow-hidden rounded-xl bg-surface-2">
              {item.image && <img src={asset(item.image.path)} alt="" loading="lazy" decoding="async" className="size-full object-cover" />}
            </span>} />)}
          </ItemList>
        </section>
      })}
  </>
}
