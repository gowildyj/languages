import { AudioButton } from '../../components/learning/AudioButton.tsx'
import { OriginalText, Translation } from '../../components/learning/ItemRow.tsx'
import { PlayAllButton } from '../../components/learning/PlayAllButton.tsx'
import { cx } from '../../components/ui/cx.ts'
import { toTracks } from '../../core/content/tracks.ts'
import { useView } from '../../hooks/stores.ts'
import type { ModuleViewProps } from '../module/ModulePage.tsx'
import { SectionHeading } from '../module/ModulePage.tsx'

export function DialogueView({ collections }: ModuleViewProps) {
  const view = useView()
  return <>{collections.map((collection) => {
    const tracks = toTracks(collection.items)
    return <section key={collection.id} aria-labelledby={collection.id}>
      <SectionHeading id={collection.id} title={collection.title}
        action={<PlayAllButton variant="quiet" label="대화 듣기" tracks={tracks} queueId={collection.id} />} />
      <ol className="space-y-3">
        {collection.items.map((item, index) => {
          const track = tracks[index]
          const right = track.voice === 1
          return <li key={item.id} className={cx('flex items-end gap-1', right && 'flex-row-reverse')}>
            <div className={cx('max-w-[82%] rounded-[22px] px-4.5 py-3', right ? 'rounded-br-md bg-accent-soft' : 'rounded-bl-md bg-surface shadow-soft')}>
              <p className="mb-0.5 text-xs font-semibold text-ink-3">{item.speaker}</p>
              <OriginalText item={item} track={track} className="text-[19px] leading-snug font-medium" />
              {view.original && item.pronunciation && <p className="mt-0.5 text-sm text-ink-3">{item.pronunciation}</p>}
              <div className="mt-1 text-[15px] text-ink-2"><Translation item={item} /></div>
            </div>
            <AudioButton track={track} />
          </li>
        })}
      </ol>
    </section>
  })}</>
}
