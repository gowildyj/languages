import { useTrackState } from '../../components/learning/AudioButton.tsx'
import { OriginalBlock, TranslationBlock, playableProps } from '../../components/learning/StudyCard.tsx'
import { cx } from '../../components/ui/cx.ts'
import type { Track } from '../../core/audio/engine.ts'
import type { LessonItem } from '../../types/content.ts'

function Bubble({ item, track }: { item: LessonItem; track: Track }) {
  const state = useTrackState(track.id)
  const right = track.voice === 1
  const playing = state === 'active' || state === 'paused'
  return <li data-follow={track.id} className={cx('flex', right && 'justify-end')}>
    <div {...playableProps(track)}
      className={cx('max-w-[86%] cursor-pointer rounded-[22px] border-2 px-4 py-3 transition-colors',
        right ? 'rounded-br-md border-transparent bg-mod-soft' : 'rounded-bl-md border-line bg-surface', playing && '!border-primary/50')}>
      <p className={cx('mb-1 text-xs font-extrabold', right ? 'text-mod-ink' : 'text-ink-3')}>{item.speaker}</p>
      <OriginalBlock item={item} playing={playing} />
      <TranslationBlock text={item.translation} />
    </div>
  </li>
}

/** One dialogue: speaker bubbles; tapping a bubble plays that line in the speaker's voice. */
export function DialogueView({ items, tracks }: { items: LessonItem[]; tracks: Track[] }) {
  return <ol className="space-y-3">{items.map((item, index) => <Bubble key={item.id} item={item} track={tracks[index]} />)}</ol>
}
