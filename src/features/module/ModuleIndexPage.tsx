import { useMemo, useState } from 'react'
import { Navigate, useParams, useSearchParams } from 'react-router-dom'
import { TopBar } from '../../components/layout/TopBar.tsx'
import { UnitRow } from '../../components/learning/UnitRow.tsx'
import { SearchField } from '../../components/ui/SearchField.tsx'
import { LoadError, Loading, ProgressBar } from '../../components/ui/Status.tsx'
import { cx } from '../../components/ui/cx.ts'
import { useProgress } from '../../hooks/stores.ts'
import { unitProgress, useLanguage } from '../../hooks/useLanguage.ts'
import { AlphabetModule } from '../alphabet/AlphabetModule.tsx'
import { THEMES, isTheme, themesIn } from '../themes/meta.ts'
import { MODULE_ICONS, unitGroup } from './meta.ts'

/** Module home: its units grouped by level, filterable by level and theme, searchable by title or topic. */
export function ModuleIndexPage() {
  const { locale: param, module: type } = useParams()
  const { locale, config, language, invalid } = useLanguage(param)
  const { heard } = useProgress()
  const [level, setLevel] = useState<string>('all')
  const [search, setSearch] = useState('')
  // The theme filter lives in the URL (?theme=cafe) so the back button returns to the same list.
  const [params, setParams] = useSearchParams()
  const themeParam = params.get('theme') ?? undefined
  const theme = isTheme(themeParam) ? themeParam : undefined
  const setTheme = (value?: string) => setParams(value ? { theme: value } : {}, { replace: true })
  const module = config.value?.modules.find((entry) => entry.type === type)
  const heardSet = useMemo(() => new Set(heard), [heard])

  if (invalid) return <Navigate replace to="/languages" />
  if (config.value && !module) return <Navigate replace to={`/learn/${locale}`} />
  const top = <TopBar back={`/learn/${param}`} title={language?.name} />
  if (config.error) return <>{top}<LoadError retry={config.retry} /></>
  if (!config.value || !module || !language || !locale) return <>{top}<Loading /></>
  if (module.type === 'alphabet') return <AlphabetModule language={language} module={module} rtl={config.value.direction === 'rtl'} />

  const Icon = MODULE_ICONS[module.type]
  const groupOf = unitGroup
  const levels = [...new Set(module.units.map(groupOf))]
  const query = search.trim().toLocaleLowerCase()
  const themes = themesIn(module.units)
  const units = module.units.filter((unit) => (level === 'all' || groupOf(unit) === level) && (!theme || unit.themes?.includes(theme)) &&
    (!query || [unit.title, unit.topic, unit.description, ...(unit.themes ?? []).map((id) => THEMES[id].title)].some((value) => value?.toLocaleLowerCase().includes(query))))
  const total = module.units.reduce((sum, unit) => sum + unit.count, 0)
  const done = module.units.reduce((sum, unit) => sum + unitProgress(unit, heardSet).learned, 0)

  return <div data-module={module.type}>
    {top}
    <header className="flex items-start gap-4 pt-1 pb-5">
      <span className="grid size-14 shrink-0 place-items-center rounded-[18px] border-b-4 border-[var(--mod-edge)] bg-mod text-on-mod"><Icon size={28} strokeWidth={2.3} /></span>
      <div className="min-w-0 flex-1">
        <h1 className="text-[26px] leading-tight font-extrabold tracking-tight">{module.title}</h1>
        <p className="mt-0.5 text-[15px] text-ink-2">단원 {module.units.length}개 · 항목 {total}개</p>
        <div className="mt-3 flex items-center gap-3">
          <ProgressBar value={total ? done / total : 0} label="학습한 항목 비율" tone="bg-mod" className="h-2.5 flex-1" />
          <span className="text-sm font-bold text-ink-2 tabular-nums">{done}/{total}</span>
        </div>
      </div>
    </header>

    {(module.units.length > 6 || levels.length > 1 || themes.length > 1) && <div className="mb-5 space-y-3">
      {module.units.length > 6 && <SearchField value={search} onChange={setSearch} placeholder="단원 제목이나 주제로 검색" />}
      {levels.length > 1 && <div className="no-scrollbar flex gap-2 overflow-x-auto">
        {(['all', ...levels] as const).map((entry) => <button key={entry} type="button" onClick={() => setLevel(entry)} aria-pressed={level === entry}
          className={cx('min-h-10 shrink-0 rounded-full border-2 px-4 text-sm font-bold', level === entry ? 'border-ink bg-ink text-bg' : 'border-line text-ink-2')}>
          {entry === 'all' ? '전체' : entry}</button>)}
      </div>}
      {themes.length > 1 && <div className="no-scrollbar flex gap-2 overflow-x-auto" role="group" aria-label="테마">
        {([undefined, ...themes] as const).map((entry) => {
          const Icon = entry && THEMES[entry].icon
          return <button key={entry ?? 'all'} type="button" onClick={() => setTheme(entry)} aria-pressed={theme === entry}
            className={cx('inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border-2 px-3.5 text-sm font-bold', theme === entry ? 'border-mod bg-mod-soft text-mod-ink' : 'border-line text-ink-2')}>
            {Icon && <Icon size={16} strokeWidth={2.4} aria-hidden />}{entry ? THEMES[entry].title : '모든 테마'}</button>
        })}
      </div>}
    </div>}

    {levels.filter((entry) => units.some((unit) => groupOf(unit) === entry)).map((entry, groupIndex) => <section key={entry} aria-labelledby={`group-${groupIndex}`} className="mb-8">
      <h2 id={`group-${groupIndex}`} className="mb-3 text-lg font-extrabold">{entry}</h2>
      <ol className="space-y-2.5">
        {units.filter((unit) => groupOf(unit) === entry).map((unit) => <li key={unit.id}>
          <UnitRow unit={unit} to={`/learn/${locale}/${module.type}/${unit.id}`} number={module.units.indexOf(unit) + 1} progress={unitProgress(unit, heardSet)} hideTheme={theme} />
        </li>)}
      </ol>
    </section>)}
    {!units.length && <p className="py-10 text-center text-ink-2">조건에 맞는 단원이 없어요.</p>}
  </div>
}
