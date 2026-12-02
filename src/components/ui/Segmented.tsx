import { cx } from './cx.ts'

export function Segmented<T extends string | number>({ label, value, options, onChange }: {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
}) {
  return <div role="radiogroup" aria-label={label} className="flex w-full gap-1 rounded-2xl bg-bg-2 p-1">
    {options.map((option) => {
      const checked = option.value === value
      return <button key={String(option.value)} type="button" role="radio" aria-checked={checked} onClick={() => onChange(option.value)}
        className={cx('min-h-11 flex-1 rounded-xl border-2 text-[15px] font-bold tabular-nums transition-colors',
          checked ? 'border-line bg-surface text-primary' : 'border-transparent text-ink-2 hover:text-ink')}>
        {option.label}
      </button>
    })}
  </div>
}
