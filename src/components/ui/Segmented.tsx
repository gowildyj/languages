import { cx } from './cx.ts'

export function Segmented<T extends string | number>({ label, value, options, onChange, size = 'md' }: {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
  size?: 'sm' | 'md'
}) {
  return <div role="radiogroup" aria-label={label} className="flex w-full rounded-2xl bg-surface-2 p-1">
    {options.map((option) => {
      const checked = option.value === value
      return <button key={String(option.value)} type="button" role="radio" aria-checked={checked}
        onClick={() => onChange(option.value)}
        className={cx('flex-1 rounded-xl font-medium tabular-nums transition-colors', size === 'sm' ? 'min-h-10 text-sm' : 'min-h-11 text-[15px]',
          checked ? 'bg-surface text-ink shadow-soft' : 'text-ink-2 hover:text-ink')}>
        {option.label}
      </button>
    })}
  </div>
}
