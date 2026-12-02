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
        action={<PlayAllButton variant="link" label="대화 듣기" tracks={tracks} queueId={collection.id} />} />
      <ol className="space-y-3">
        {collection.items.map((item, index) => {
          const track = tracks[index]
          const right = track.voice === 1
          return <li key={item.id} className={cx('flex items-end gap-2', right && 'flex-row-reverse')}>
            <div className={cx('max-w-[84%] rounded-[22px] border-2 px-4 py-3', right ? 'rounded-br-md border-transparent bg-mod-soft' : 'rounded-bl-md border-line bg-surface')}>
              <p className={cx('mb-0.5 text-xs font-extrabold', right ? 'text-mod' : 'text-ink-3')}>{item.speaker}</p>
              <OriginalText item={item} track={track} className="text-[18px] leading-snug font-semibold" />
              {view.original && view.pronunciation && item.pronunciation && <p className="mt-0.5 text-sm text-ink-3">{item.pronunciation}</p>}
              <div className="mt-1 text-[15px] text-ink-2"><Translation item={item} /></div>
            </div>
            <AudioButton track={track} size="sm" className="mb-1" />
          </li>
        })}
      </ol>
    </section>
  })}</>
}
