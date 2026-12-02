import { Eye, EyeOff } from 'lucide-react'
import type { ReactNode } from 'react'
import { viewStore } from '../../core/storage/view.ts'
import { useView } from '../../hooks/stores.ts'
import { cx } from '../ui/cx.ts'
import { SettingsButton } from './PlaybackSettings.tsx'

function HideToggle({ name, label }: { name: 'original' | 'translation'; label: string }) {
  const view = useView()
  const shown = view[name]
  const Icon = shown ? Eye : EyeOff
  return <button type="button" aria-pressed={!shown} onClick={() => viewStore.toggle(name)} aria-label={`${label} ${shown ? '가리기' : '보이기'}`}
    className={cx('inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-bold transition-colors',
      shown ? 'text-ink-2 hover:bg-bg-2 hover:text-ink' : 'bg-ink text-bg')}>
    <Icon size={18} strokeWidth={2.2} />{label}
  </button>
}

/** Sticky bar: cover the learning language / the Korean meaning, and playback settings. */
export function StudyToolbar({ languageName, translation = true, children }: { languageName: string; translation?: boolean; children?: ReactNode }) {
  return <div className="sticky top-[60px] z-20 -mx-4 mb-4 border-b-2 border-line bg-bg px-4 py-2 lg:top-0 lg:-mx-8 lg:px-8">
    <div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
      {children}
      <span className="flex-1" />
      <HideToggle name="original" label={languageName} />
      {translation && <HideToggle name="translation" label="한국어" />}
      <SettingsButton />
    </div>
  </div>
}
