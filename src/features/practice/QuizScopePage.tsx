import { CalendarCheck, Check, ChevronDown, CircleX, Minus, Star } from 'lucide-react'
import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { PageTitle, TopBar } from '../../components/layout/TopBar.tsx'
import { LoadError, Loading } from '../../components/ui/Status.tsx'
import { cx } from '../../components/ui/cx.ts'
import { readLocal, writeLocal } from '../../core/storage/local.ts'
import { usePrefs, useProgress } from '../../hooks/stores.ts'
import { REVIEW_TITLES, reviewIdsIn } from '../../hooks/useReview.ts'
import type { ReviewKind } from '../../hooks/useReview.ts'
import { useLanguage } from '../../hooks/useLanguage.ts'
import type { Unit } from '../../types/content.ts'
import { MODULE_ICONS, unitGroup, unitLabel } from '../module/meta.ts'

export const QUIZ_MODULES = ['vocabulary', 'sentences'] as const

/** Checkbox that can also show "some selected". */
function Tick({ state }: { state: 'all' | 'some' | 'none' }) {
  return <span aria-hidden className={cx('grid size-6 shrink-0 place-items-center rounded-md border-2', state === 'none' ? 'border-edge' : 'border-primary bg-primary text-on-color')}>
    {state === 'all' ? <Check size={15} strokeWidth={3.5} /> : state === 'some' ? <Minus size={15} strokeWidth={3.5} /> : null}
  </span>
}

/**
 * Step 1: choose the units the quiz draws from. Tabs switch between words and sentences
 * (selections are kept across tabs); inside, units are grouped like the module page
 * (A1 입문, HSK 1급 …) and each group can be selected or folded as a whole.
 */
export function QuizScopePage() {
  const { locale: param } = useParams()
  const { language: preferred } = usePrefs()
  const navigate = useNavigate()
  const { locale, config, language, invalid } = useLanguage(param ?? preferred)
  const [selected, setSelected] = useState<string[]>(() => {
    const saved = readLocal(`quiz-scope:${param}`)
    return Array.isArray(saved) ? saved.filter((value): value is string => typeof value === 'string') : []
  })
  const [tab, setTab] = useState<string>()
  const [folded, setFolded] = useState<Record<string, boolean>>({})
  const progress = useProgress()

  if (!param && preferred) return <Navigate replace to={`/practice/${preferred}`} />
  if (invalid) return <Navigate replace to="/languages" />
  const top = <TopBar title={<span className="lg:hidden">퀴즈</span>} />
  if (config.error) return <>{top}<LoadError retry={config.retry} /></>
  if (!config.value || !language || !locale) return <>{top}<Loading /></>

  const modules = config.value.modules.filter((module) => (QUIZ_MODULES as readonly string[]).includes(module.type))
  const allUnits = modules.flatMap((module) => module.units)
  const valid = selected.filter((id) => allUnits.some((unit) => unit.id === id))
  const active = modules.find((module) => module.type === tab) ?? modules[0]
  const count = allUnits.filter((unit) => valid.includes(unit.id)).reduce((sum, unit) => sum + unit.count, 0)
  const stateOf = (units: Unit[]) => {
    const picked = units.filter((unit) => valid.includes(unit.id)).length
    return picked === 0 ? 'none' : picked === units.length ? 'all' : 'some'
  }
  const toggle = (units: Unit[], on: boolean) => {
    const ids = units.map((unit) => unit.id)
    setSelected(on ? [...new Set([...valid, ...ids])] : valid.filter((id) => !ids.includes(id)))
  }
  const next = () => {
    writeLocal(`quiz-scope:${locale}`, valid)
    navigate(`/practice/${locale}/setup?units=${valid.join(',')}`)
  }
  const groups = active ? [...new Set(active.units.map(unitGroup))].map((name) => ({ name, units: active.units.filter((unit) => unitGroup(unit) === name) })) : []
  // Long modules start with groups folded so the page stays short; short ones start open.
  const isFolded = (name: string) => folded[`${active?.type}|${name}`] ?? (active ? active.units.length > 12 : false)

  return <div data-module="practice">
    {top}
    <div className="hidden lg:block"><PageTitle title="퀴즈" /></div>
    {/* Review: quiz straight from today's due items or saved lists. */}
    <div className="mb-6 grid grid-cols-3 gap-2">
      {([['due', CalendarCheck, 'text-primary'], ['favorites', Star, 'text-[#f5a300]'], ['review', CircleX, 'text-danger']] as const).map(([kind, Icon, tone]) => {
        const count = reviewIdsIn(config.value!, progress, kind as ReviewKind).length
        return <button key={kind} type="button" disabled={!count} onClick={() => navigate(`/practice/${locale}/setup?review=${kind}`)}
          className="press flex min-h-[84px] flex-col items-center justify-center gap-1 px-1.5 py-2 text-center disabled:opacity-50">
          <Icon size={22} strokeWidth={2.3} className={tone} />
          <span className="text-[14px] leading-tight font-extrabold">{REVIEW_TITLES[kind as ReviewKind]}</span>
          <span className="text-xs font-bold text-ink-3 tabular-nums">{count}개</span>
        </button>
      })}
    </div>

    <p className="mb-4 text-[17px] font-bold">어떤 단원으로 풀어 볼까요? <span className="block text-sm font-medium text-ink-2">단어와 문장을 섞어서 골라도 돼요.</span></p>

    <div role="tablist" aria-label="모듈" className="sticky top-[60px] z-20 -mx-4 mb-4 flex gap-2 border-b-2 border-line bg-bg px-4 py-2.5 lg:top-0 lg:-mx-8 lg:px-8">
      {modules.map((module) => {
        const Icon = MODULE_ICONS[module.type]
        const picked = module.units.filter((unit) => valid.includes(unit.id)).length
        const current = module === active
        return <button key={module.type} type="button" role="tab" aria-selected={current} onClick={() => setTab(module.type)} data-module={module.type}
          className={cx('inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full border-2 px-4 text-[15px] font-bold', current ? 'border-ink bg-ink text-bg' : 'border-line text-ink-2')}>
          <Icon size={18} strokeWidth={2.4} className={current ? undefined : 'text-mod-ink'} />{module.title}
          {picked > 0 && <span className={cx('rounded-full px-2 text-xs tabular-nums', current ? 'bg-bg/20' : 'bg-primary-soft text-primary')}>{picked}</span>}
        </button>
      })}
    </div>

    {active && <section role="tabpanel" aria-label={active.title} data-module={active.type}>
      <button type="button" role="checkbox" aria-checked={stateOf(active.units) === 'all'} onClick={() => toggle(active.units, stateOf(active.units) !== 'all')}
        className={cx('press mb-4 flex w-full items-center gap-3.5 px-4 py-3 text-left', stateOf(active.units) === 'all' && '!border-primary !bg-primary-soft')}>
        <Tick state={stateOf(active.units)} />
        <span className="flex-1 font-extrabold">{active.title} 전체</span>
        <span className="text-sm font-bold text-ink-3 tabular-nums">{active.units.length}단원 · {active.units.reduce((sum, unit) => sum + unit.count, 0)}개</span>
      </button>

      {groups.map(({ name, units }) => {
        const state = stateOf(units)
        const closed = isFolded(name)
        const picked = units.filter((unit) => valid.includes(unit.id)).length
        return <div key={name} className="mb-3 overflow-hidden rounded-[20px] border-2 border-line">
          <div className="flex items-center bg-bg-2">
            <button type="button" role="checkbox" aria-checked={state === 'all'} aria-label={`${name} 전체 선택`} onClick={() => toggle(units, state !== 'all')}
              className="flex min-h-14 items-center pr-2 pl-4"><Tick state={state} /></button>
            <button type="button" aria-expanded={!closed} onClick={() => setFolded({ ...folded, [`${active.type}|${name}`]: !closed })}
              className="flex min-h-14 flex-1 items-center gap-2 pr-4 pl-1 text-left">
              <span className="flex-1 font-extrabold">{name}</span>
              <span className="text-sm font-bold text-ink-3 tabular-nums">{picked ? `${picked}/` : ''}{units.length}단원</span>
              <ChevronDown size={20} strokeWidth={2.4} className={cx('text-ink-3 transition-transform', !closed && 'rotate-180')} />
            </button>
          </div>
          {!closed && <ul className="divide-y-2 divide-line">
            {units.map((unit) => {
              const on = valid.includes(unit.id)
              return <li key={unit.id}>
                <button type="button" role="checkbox" aria-checked={on} onClick={() => toggle([unit], !on)}
                  className={cx('flex min-h-14 w-full items-center gap-3.5 px-4 py-2.5 text-left transition-colors', on ? 'bg-primary-soft' : 'hover:bg-bg-2')}>
                  <Tick state={on ? 'all' : 'none'} />
                  <span className="min-w-0 flex-1"><span className="block truncate font-bold">{unitLabel(unit)}</span>
                    {unit.topic && unit.topic !== unit.title && <span className="text-xs font-bold text-ink-3">{unit.topic}</span>}</span>
                  <span className="text-sm font-semibold text-ink-3 tabular-nums">{unit.count}개</span>
                </button>
              </li>
            })}
          </ul>}
        </div>
      })}
    </section>}

    <div className="sticky bottom-[calc(60px+env(safe-area-inset-bottom))] z-10 -mx-4 mt-4 border-t-2 border-line bg-bg px-4 py-3 lg:bottom-0 lg:-mx-8 lg:px-8">
      <p className="mb-2 text-center text-sm font-semibold text-ink-2 tabular-nums">
        {modules.map((module) => `${module.title} ${module.units.filter((unit) => valid.includes(unit.id)).length}단원`).join(' · ')}
        {valid.length > 0 && <button type="button" onClick={() => setSelected([])} className="ml-2 font-bold text-primary">모두 해제</button>}
      </p>
      <button type="button" disabled={count < 4} onClick={next} className="btn btn-primary w-full">
        {count ? count < 4 ? '항목이 4개 이상 필요해요' : `${count}개 항목으로 다음` : '단원을 선택하세요'}</button>
    </div>
  </div>
}
