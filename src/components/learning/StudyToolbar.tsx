import { ChevronsDownUp, ChevronsUpDown, Eye, EyeOff } from 'lucide-react'
import { useSyncExternalStore } from 'react'
import { expandStore } from '../../core/storage/expand.ts'
import { viewStore } from '../../core/storage/view.ts'
import { useView } from '../../hooks/stores.ts'
import { cx } from '../ui/cx.ts'
import { SettingsButton } from './PlaybackSettings.tsx'

function HideToggle({ name, label }: { name: 'original' | 'translation'; label: string }) {
  const view = useView()
  const shown = view[name]
  const Icon = shown ? Eye : EyeOff
  return <button type="button" aria-pressed={!shown} onClick={() => viewStore.toggle(name)} aria-label={`${label} ${shown ? '가리기' : '보이기'}`}
    className={cx('inline-flex min-h-10 shrink-0 items-center gap-1 rounded-full px-2.5 text-[13px] font-bold transition-colors',
      shown ? 'text-ink-2 hover:bg-bg-2 hover:text-ink' : 'bg-ink text-bg')}>
    <Icon size={16} strokeWidth={2.3} />{label}
  </button>
}

export function ExpandAllButton() {
  const { all } = useSyncExternalStore(expandStore.subscribe, expandStore.get)
  const Icon = all ? ChevronsDownUp : ChevronsUpDown
  return <button type="button" onClick={expandStore.toggle} aria-pressed={all} aria-label={all ? '모두 접기' : '모두 펼치기'} title={all ? '모두 접기' : '모두 펼치기'}
    className="grid size-10 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-bg-2 hover:text-ink">
    <Icon size={19} strokeWidth={2.3} />
  </button>
}

/**
 * Compact study controls that fit next to the back button in the top bar: cover the learning
 * language / Korean, expand or collapse all cards, and playback settings.
 */
export function StudyControls({ languageName, translation = true, expandable = false }: { languageName: string; translation?: boolean; expandable?: boolean }) {
  return <div className="no-scrollbar -mr-2 flex min-w-0 items-center gap-0.5 overflow-x-auto">
    <HideToggle name="original" label={languageName} />
    {translation && <HideToggle name="translation" label="한국어" />}
    {expandable && <ExpandAllButton />}
    <SettingsButton compact />
  </div>
}
