import { Check, ChevronRight } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { TopBar } from '../../components/layout/TopBar.tsx'
import { SearchField } from '../../components/ui/SearchField.tsx'
import { LoadError, Loading, ProgressBar } from '../../components/ui/Status.tsx'
import { cx } from '../../components/ui/cx.ts'
import { useProgress } from '../../hooks/stores.ts'
import { unitProgress, useLanguage } from '../../hooks/useLanguage.ts'
import type { Level } from '../../types/content.ts'
import { AlphabetModule } from '../alphabet/AlphabetModule.tsx'
import { LEVEL_LABELS, MODULE_ICONS } from './meta.ts'

/** Module home: its units grouped by level, filterable by level and searchable by title or topic. */
export function ModuleIndexPage() {
  const { locale: param, module: type } = useParams()
  const { locale, config, language, invalid } = useLanguage(param)
  const { heard } = useProgress()
  const [level, setLevel] = useState<Level | 'all'>('all')
  const [search, setSearch] = useState('')
  const module = config.value?.modules.find((entry) => entry.type === type)
  const heardSet = useMemo(() => new Set(heard), [heard])

  if (invalid) return <Navigate replace to="/languages" />
  if (config.value && !module) return <Navigate replace to={`/learn/${locale}`} />
  const top = <TopBar back={`/learn/${param}`} title={language?.name} />
  if (config.error) return <>{top}<LoadError retry={config.retry} /></>
  if (!config.value || !module || !language || !locale) return <>{top}<Loading /></>
  if (module.type === 'alphabet') return <AlphabetModule language={language} module={module} />

  const Icon = MODULE_ICONS[module.type]
  const levels = [...new Set(module.units.map((unit) => unit.level))]
  const query = search.trim().toLocaleLowerCase()
  const units = module.units.filter((unit) => (level === 'all' || unit.level === level) &&
    (!query || [unit.title, unit.topic, unit.description].some((value) => value?.toLocaleLowerCase().includes(query))))
  const total = module.units.reduce((sum, unit) => sum + unit.count, 0)
  const done = module.units.reduce((sum, unit) => sum + unitProgress(unit.id, unit.count, heardSet).heard, 0)

  return <div data-module={module.type}>
    {top}
    <header className="flex items-start gap-4 pt-1 pb-5">
      <span className="grid size-14 shrink-0 place-items-center rounded-[18px] border-b-4 border-[var(--mod-edge)] bg-mod text-white"><Icon size={28} strokeWidth={2.3} /></span>
      <div className="min-w-0 flex-1">
        <h1 className="text-[26px] leading-tight font-extrabold tracking-tight">{module.title}</h1>
        <p className="mt-0.5 text-[15px] text-ink-2">단원 {module.units.length}개 · 항목 {total}개</p>
        <div className="mt-3 flex items-center gap-3">
          <ProgressBar value={total ? done / total : 0} label="들은 항목 비율" tone="bg-mod" className="h-2.5 flex-1" />
          <span className="text-sm font-bold text-ink-2 tabular-nums">{done}/{total}</span>
        </div>
      </div>
    </header>

    {(module.units.length > 6 || levels.length > 1) && <div className="mb-5 space-y-3">
      {module.units.length > 6 && <SearchField value={search} onChange={setSearch} placeholder="단원 제목이나 주제로 검색" />}
      {levels.length > 1 && <div className="no-scrollbar flex gap-2 overflow-x-auto">
        {(['all', ...levels] as const).map((entry) => <button key={entry} type="button" onClick={() => setLevel(entry)} aria-pressed={level === entry}
          className={cx('min-h-10 shrink-0 rounded-full border-2 px-4 text-sm font-bold', level === entry ? 'border-ink bg-ink text-bg' : 'border-line text-ink-2')}>
          {entry === 'all' ? '전체' : `${entry} ${LEVEL_LABELS[entry]}`}</button>)}
      </div>}
    </div>}

    {levels.filter((entry) => units.some((unit) => unit.level === entry)).map((entry) => <section key={entry} aria-labelledby={`level-${entry}`} className="mb-8">
      <h2 id={`level-${entry}`} className="mb-3 flex items-baseline gap-2 text-lg font-extrabold">{entry}<span className="text-[15px] font-bold text-ink-3">{LEVEL_LABELS[entry]}</span></h2>
      <ol className="space-y-2.5">
        {units.filter((unit) => unit.level === entry).map((unit) => {
          const progress = unitProgress(unit.id, unit.count, heardSet)
          const complete = progress.heard === progress.total
          return <li key={unit.id}>
            <Link to={`/learn/${locale}/${module.type}/${unit.id}`} className="press flex items-center gap-3.5 p-4">
              <span className={cx('grid size-11 shrink-0 place-items-center rounded-full border-2 text-sm font-extrabold tabular-nums',
                complete ? 'border-transparent bg-success text-white' : 'border-line text-ink-2')}>
                {complete ? <Check size={20} strokeWidth={3} /> : module.units.indexOf(unit) + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[17px] font-extrabold">{unit.title}</span>
                {unit.description && <span className="line-clamp-1 text-sm text-ink-2">{unit.description}</span>}
                <span className="mt-1.5 flex items-center gap-2 text-xs font-bold text-ink-3">
                  {unit.topic && <span className="rounded-md bg-bg-2 px-1.5 py-0.5">{unit.topic}</span>}
                  <span className="tabular-nums">{progress.heard}/{progress.total}</span>
                </span>
              </span>
              <ChevronRight size={22} className="text-ink-3" />
            </Link>
          </li>
        })}
      </ol>
    </section>)}
    {!units.length && <p className="py-10 text-center text-ink-2">조건에 맞는 단원이 없어요.</p>}
  </div>
}
