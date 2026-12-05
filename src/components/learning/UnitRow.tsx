import { Check, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { unitLabel } from '../../features/module/meta.ts'
import { THEMES } from '../../features/themes/meta.ts'
import type { ThemeId, Unit } from '../../types/content.ts'
import { cx } from '../ui/cx.ts'

/**
 * One unit in a list: number (or a check when every item is learned), title, description and
 * small tags. A unit shows every theme it belongs to, in the same place on every list, so a row
 * under the 카페 filter reads "카페 · 식당" rather than only "식당"; the filtered theme is highlighted.
 * Units without themes (grammar, part-of-speech word lists) show their topic instead.
 */
export function UnitRow({ unit, to, number, progress, activeTheme }: {
  unit: Unit
  to: string
  number: number | string
  progress: { learned: number; total: number }
  /** The theme the list is filtered by: its tag is highlighted to show why the unit is listed. */
  activeTheme?: ThemeId
}) {
  const complete = progress.learned === progress.total
  const tags = unit.themes?.length
    ? [...unit.themes].sort((a, b) => Number(b === activeTheme) - Number(a === activeTheme)).map((theme) => ({ key: theme, title: THEMES[theme].title, active: theme === activeTheme }))
    : unit.topic && unit.topic !== unit.title ? [{ key: unit.topic, title: unit.topic, active: false }] : []
  return <Link to={to} className="press flex items-center gap-3.5 p-4">
    <span className={cx('grid size-11 shrink-0 place-items-center rounded-full border-2 text-sm font-extrabold tabular-nums',
      complete ? 'border-transparent bg-success text-on-color' : 'border-line text-ink-2')}>
      {complete ? <Check size={20} strokeWidth={3} aria-label="모두 학습함" /> : number}
    </span>
    <span className="min-w-0 flex-1">
      <span className="block truncate text-[17px] font-extrabold">{unitLabel(unit)}</span>
      {unit.description && <span className="line-clamp-1 text-sm text-ink-2">{unit.description}</span>}
      <span className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs font-bold text-ink-3">
        {tags.map((tag) => <span key={tag.key} className={cx('rounded-md px-1.5 py-0.5', tag.active ? 'bg-mod-soft text-mod-ink' : 'bg-bg-2')}>{tag.title}</span>)}
        <span className="ml-0.5 tabular-nums">{progress.learned}/{progress.total}</span>
      </span>
    </span>
    <ChevronRight size={22} className="text-ink-3" />
  </Link>
}
