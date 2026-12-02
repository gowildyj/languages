import { cx } from './cx.ts'

export function Switch({ checked, onChange, label, description }: { checked: boolean; onChange: (value: boolean) => void; label: string; description?: string }) {
  return <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
    className="flex min-h-12 w-full items-center justify-between gap-4 text-left">
    <span><span className="block text-[15px] font-medium">{label}</span>{description && <span className="block text-sm text-ink-2">{description}</span>}</span>
    <span aria-hidden className={cx('relative h-7 w-12 shrink-0 rounded-full transition-colors', checked ? 'bg-accent' : 'bg-line')}>
      <span className={cx('absolute top-0.5 size-6 rounded-full bg-white shadow transition-transform', checked ? 'translate-x-[22px]' : 'translate-x-0.5')} />
    </span>
  </button>
}
