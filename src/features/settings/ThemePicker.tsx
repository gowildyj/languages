import { Check } from 'lucide-react'
import { cx } from '../../components/ui/cx.ts'
import { THEMES, prefsStore } from '../../core/storage/prefs.ts'
import { usePrefs } from '../../hooks/stores.ts'

/** Each option renders a tiny live preview by setting data-theme on its own card. */
export function ThemePicker() {
  const { theme } = usePrefs()
  return <div role="radiogroup" aria-label="테마" className="grid grid-cols-3 gap-2.5">
    {THEMES.map((option) => {
      const on = option.value === theme
      return <button key={option.value} type="button" role="radio" aria-checked={on} onClick={() => prefsStore.set({ theme: option.value })}
        data-theme={option.value}
        className={cx('relative overflow-hidden rounded-2xl border-2 bg-bg p-2.5 text-left text-ink transition-colors', on ? 'border-primary' : 'border-line')}>
        <span aria-hidden className="grid grid-cols-2 gap-1">
          {(['sentences', 'vocabulary', 'alphabet', 'grammar'] as const).map((module) => <span key={module} data-module={module} className="h-6 rounded-md bg-mod" />)}
        </span>
        <span aria-hidden className="mt-2 block h-5 rounded-md bg-primary" />
        <span className="mt-2 block text-sm font-extrabold">{option.label}</span>
        <span className="block text-[11px] leading-tight text-ink-3">{option.description}</span>
        {on && <span className="absolute top-1.5 right-1.5 grid size-5 place-items-center rounded-full bg-primary text-on-color"><Check size={13} strokeWidth={3.5} /></span>}
      </button>
    })}
  </div>
}
