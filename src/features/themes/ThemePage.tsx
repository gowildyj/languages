import { useCallback, useMemo, useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { TopBar } from '../../components/layout/TopBar.tsx'
import { PlayAllButton } from '../../components/learning/PlayAllButton.tsx'
import { UnitRow } from '../../components/learning/UnitRow.tsx'
import { LoadError, Loading, ProgressBar } from '../../components/ui/Status.tsx'
import { cx } from '../../components/ui/cx.ts'
import { loadUnits } from '../../core/content/load.ts'
import { toTracks } from '../../core/content/tracks.ts'
import { useProgress } from '../../hooks/stores.ts'
import { unitProgress, useLanguage } from '../../hooks/useLanguage.ts'
import { useResource } from '../../hooks/useResource.ts'
import type { Level, ModuleType } from '../../types/content.ts'
import { LEVEL_LABELS, MODULE_ICONS } from '../module/meta.ts'
import { SITUATIONS, THEMES, isTheme } from './meta.ts'

const ORDER: ModuleType[] = ['vocabulary', 'sentences', 'dialogues', 'grammar']

/**
 * A theme across modules: the words, sentences and dialogues for one situation (e.g. 숙소),
 * grouped by module and filterable by level, with one button to hear all of it.
 */
export function ThemePage() {
  const { locale: param, theme: themeParam } = useParams()
  const { locale, config, language, invalid } = useLanguage(param)
  const { heard } = useProgress()
  const heardSet = useMemo(() => new Set(heard), [heard])
  const [level, setLevel] = useState<Level | 'all'>('all')
  const theme = isTheme(themeParam) ? themeParam : undefined

  const modules = useMemo(() => (config.value?.modules ?? [])
    .filter((module) => ORDER.includes(module.type))
    .sort((a, b) => ORDER.indexOf(a.type) - ORDER.indexOf(b.type))
    .map((module) => ({ ...module, units: module.units.filter((unit) => theme && unit.themes?.includes(theme)) }))
    .filter((module) => module.units.length), [config.value, theme])
  const levels = [...new Set(modules.flatMap((module) => module.units.map((unit) => unit.level)))].sort()
  const shown = modules.map((module) => ({ ...module, units: module.units.filter((unit) => level === 'all' || unit.level === level) })).filter((module) => module.units.length)
  const units = shown.flatMap((module) => module.units)

  const loader = useCallback((key: string) => loadUnits(key.split('|')), [])
  const loaded = useResource(units.length ? units.map((unit) => unit.path).join('|') : undefined, loader)
  const tracks = useMemo(() => (loaded.value ?? []).flatMap((collection) => toTracks(collection.items)), [loaded.value])

  if (invalid || !theme) return <Navigate replace to={param ? `/learn/${param}` : '/languages'} />
  const top = <TopBar back={`/learn/${param}`} title={language?.name} />
  if (config.error) return <>{top}<LoadError retry={config.retry} /></>
  if (!config.value || !language || !locale) return <>{top}<Loading /></>
  if (!modules.length) return <Navigate replace to={`/learn/${locale}`} />

  const meta = THEMES[theme]
  const Icon = meta.icon
  const progress = units.map((unit) => unitProgress(unit, heardSet)).reduce((sum, value) => ({ learned: sum.learned + value.learned, total: sum.total + value.total }), { learned: 0, total: 0 })

  return <div data-module="listening">
    {top}
    <header className="flex items-start gap-4 pt-1 pb-5">
      <span className="grid size-14 shrink-0 place-items-center rounded-[18px] border-b-4 border-[var(--mod-edge)] bg-mod text-on-mod"><Icon size={28} strokeWidth={2.3} /></span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-ink-3">{SITUATIONS.filter((situation) => meta.situations.includes(situation.id)).map((situation) => situation.title).join(' · ')}</p>
        <h1 className="text-[26px] leading-tight font-extrabold tracking-tight">{meta.title}</h1>
        <div className="mt-3 flex items-center gap-3">
          <ProgressBar value={progress.total ? progress.learned / progress.total : 0} label="학습한 항목 비율" tone="bg-mod" className="h-2.5 flex-1" />
          <span className="text-sm font-bold text-ink-2 tabular-nums">{progress.learned}/{progress.total}</span>
        </div>
      </div>
    </header>

    <PlayAllButton tracks={tracks} queueId={`theme:${locale}:${theme}:${level}`} label={loaded.value ? '이 테마 전체 듣기' : '불러오는 중…'} className="w-full" />

    {levels.length > 1 && <div className="no-scrollbar mt-5 flex gap-2 overflow-x-auto">
      {(['all', ...levels] as const).map((entry) => <button key={entry} type="button" onClick={() => setLevel(entry)} aria-pressed={level === entry}
        className={cx('min-h-10 shrink-0 rounded-full border-2 px-4 text-sm font-bold', level === entry ? 'border-ink bg-ink text-bg' : 'border-line text-ink-2')}>
        {entry === 'all' ? '모든 레벨' : `${entry} ${LEVEL_LABELS[entry]}`}</button>)}
    </div>}

    {shown.map((module) => {
      const ModuleIcon = MODULE_ICONS[module.type]
      return <section key={module.type} data-module={module.type} aria-labelledby={`theme-${module.type}`} className="mt-8">
        <h2 id={`theme-${module.type}`} className="mb-3 flex items-center gap-2 text-lg font-extrabold">
          <span className="grid size-8 place-items-center rounded-xl bg-mod text-on-mod"><ModuleIcon size={17} strokeWidth={2.4} /></span>{module.title}
        </h2>
        <ol className="space-y-2.5">
          {module.units.map((unit) => <li key={unit.id}>
            <UnitRow unit={unit} to={`/learn/${locale}/${module.type}/${unit.id}`} number={unit.level} progress={unitProgress(unit, heardSet)} activeTheme={theme} />
          </li>)}
        </ol>
      </section>
    })}
  </div>
}
