import { Eye, EyeOff, GalleryHorizontal, LayoutList } from 'lucide-react'
import type { ReactNode } from 'react'
import { viewStore } from '../../core/storage/view.ts'
import type { View } from '../../core/storage/view.ts'
import { useView } from '../../hooks/stores.ts'
import { cx } from '../ui/cx.ts'
import { SettingsButton } from './PlaybackSettings.tsx'

function Toggle({ name, label }: { name: keyof View; label: string }) {
  const view = useView()
  const on = view[name]
  const Icon = name === 'cards' ? (on ? GalleryHorizontal : LayoutList) : on ? Eye : EyeOff
  const text = name === 'cards' ? (on ? '카드' : '목록') : label
  return <button type="button" aria-pressed={name === 'cards' ? undefined : on} onClick={() => viewStore.toggle(name)}
    aria-label={name === 'cards' ? `보기 방식: ${text} (전환)` : `${label} ${on ? '숨기기' : '보이기'}`}
    className={cx('inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-medium transition-colors hover:bg-surface-2',
      on || name === 'cards' ? 'text-ink' : 'text-ink-3')}>
    <Icon size={17} strokeWidth={1.9} />{text}
  </button>
}

/** Sticky bar: play-all on the left, display toggles and playback settings on the right. */
export function StudyToolbar({ playAll, toggles = ['original', 'translation'], children }: {
  playAll?: ReactNode
  toggles?: (keyof View)[]
  children?: ReactNode
}) {
  const labels: Record<keyof View, string> = { original: '원문', translation: '뜻', pronunciation: '발음', cards: '카드' }
  return <div className="sticky top-0 z-20 -mx-5 mb-5 bg-bg/90 px-5 py-2.5 backdrop-blur-md lg:-mx-10 lg:px-10">
    <div className="flex items-center gap-2">
      {playAll}
      <div className="no-scrollbar -my-1 flex flex-1 items-center justify-end gap-1.5 overflow-x-auto py-1">
        {children}
        {toggles.map((name) => <Toggle key={name} name={name} label={labels[name]} />)}
        <SettingsButton />
      </div>
    </div>
  </div>
}
