import { useState } from 'react'
import { Link } from 'react-router-dom'
import { cx } from '../../components/ui/cx.ts'
import { unitProgress } from '../../hooks/useLanguage.ts'
import type { Unit } from '../../types/content.ts'
import { SITUATIONS, THEMES, themesIn, type SituationId } from './meta.ts'

const KEY = 'languages:situation'
const readSituation = (): SituationId => {
  try { return localStorage.getItem(KEY) === 'travel' ? 'travel' : 'daily' } catch { return 'daily' }
}

/** Language home: 일상 / 여행 tabs, each listing the themes that have content (카페, 숙소 …). */
export function SituationThemes({ locale, units, learned }: { locale: string; units: Unit[]; learned: Set<string> }) {
  const [situation, setSituation] = useState(readSituation)
  const choose = (id: SituationId) => {
    setSituation(id)
    try { localStorage.setItem(KEY, id) } catch { /* the choice just isn't remembered */ }
  }
  // Grammar examples have no themes; vocabulary examples share their word unit's themes and count too.
  const themes = themesIn(units, situation)
  if (!themesIn(units).length) return null
  const current = SITUATIONS.find((entry) => entry.id === situation)!
  return <section aria-labelledby="situations" className="mt-9">
    <div className="mb-3 flex items-center gap-3">
      <h2 id="situations" className="flex-1 text-xl font-extrabold">상황별 학습</h2>
      <div role="tablist" aria-label="상황" className="flex rounded-full bg-bg-2 p-1">
        {SITUATIONS.map((entry) => <button key={entry.id} type="button" role="tab" aria-selected={situation === entry.id} onClick={() => choose(entry.id)}
          className={cx('min-h-9 rounded-full px-4 text-sm font-extrabold', situation === entry.id ? 'bg-surface text-ink shadow-[0_1px_0_var(--line)]' : 'text-ink-2')}>{entry.title}</button>)}
      </div>
    </div>
    <p className="mb-3 text-sm text-ink-2">{current.description}</p>
    <ul role="tabpanel" aria-label={current.title} className="grid grid-cols-2 gap-2.5">
      {themes.map((theme) => {
        const meta = THEMES[theme]
        const Icon = meta.icon
        const own = units.filter((unit) => unit.themes?.includes(theme))
        const progress = own.map((unit) => unitProgress(unit, learned)).reduce((sum, value) => ({ learned: sum.learned + value.learned, total: sum.total + value.total }), { learned: 0, total: 0 })
        return <li key={theme}>
          <Link to={`/learn/${locale}/theme/${theme}`} className="press flex h-full min-h-[68px] items-center gap-3 p-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary-soft text-primary"><Icon size={22} strokeWidth={2.3} /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[16px] leading-tight font-extrabold break-keep">{meta.title}</span>
              <span className="mt-0.5 block text-xs font-bold text-ink-3 tabular-nums">{progress.learned}/{progress.total}</span>
            </span>
          </Link>
        </li>
      })}
    </ul>
  </section>
}
