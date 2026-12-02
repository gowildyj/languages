import { Eye, EyeOff, GalleryHorizontal, LayoutList } from 'lucide-react'
import type { ReactNode } from 'react'
import { viewStore } from '../../core/storage/view.ts'
import type { View } from '../../core/storage/view.ts'
import { useView } from '../../hooks/stores.ts'
import { cx } from '../ui/cx.ts'
import { SettingsButton } from './PlaybackSettings.tsx'

const LABELS: Record<keyof View, string> = { original: '원문', translation: '뜻', pronunciation: '발음', cards: '카드' }

function Toggle({ name }: { name: keyof View }) {
  const view = useView()
  const on = view[name]
  if (name === 'cards') {
    const Icon = on ? LayoutList : GalleryHorizontal
    return <button type="button" onClick={() => viewStore.toggle('cards')} aria-label={on ? '목록으로 보기' : '카드로 보기'}
      className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-bold text-ink-2 hover:bg-bg-2 hover:text-ink">
      <Icon size={19} strokeWidth={2.2} />{on ? '목록' : '카드'}
    </button>
  }
  const Icon = on ? Eye : EyeOff
  return <button type="button" aria-pressed={on} onClick={() => viewStore.toggle(name)} aria-label={`${LABELS[name]} ${on ? '숨기기' : '보이기'}`}
    className={cx('inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-bold hover:bg-bg-2', on ? 'text-ink-2 hover:text-ink' : 'text-ink-3 line-through decoration-2')}>
    <Icon size={19} strokeWidth={2.2} />{LABELS[name]}
  </button>
}

/** Sticky bar under the page header: play-all, display toggles and playback settings. */
export function StudyToolbar({ playAll, toggles = ['original', 'translation'] }: { playAll?: ReactNode; toggles?: (keyof View)[] }) {
  return <div className="sticky top-[60px] z-20 -mx-4 mb-4 border-b-2 border-line bg-bg px-4 py-2.5 lg:top-0 lg:-mx-8 lg:px-8">
    <div className="flex items-center gap-2">
      {playAll}
      <div className="no-scrollbar -my-1 flex flex-1 items-center justify-end overflow-x-auto py-1">
        {toggles.map((name) => <Toggle key={name} name={name} />)}
        <SettingsButton />
      </div>
    </div>
  </div>
}
