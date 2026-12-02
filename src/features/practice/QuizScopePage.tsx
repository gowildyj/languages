import { Check } from 'lucide-react'
import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { PageTitle, TopBar } from '../../components/layout/TopBar.tsx'
import { LoadError, Loading } from '../../components/ui/Status.tsx'
import { cx } from '../../components/ui/cx.ts'
import { readLocal, writeLocal } from '../../core/storage/local.ts'
import { usePrefs } from '../../hooks/stores.ts'
import { useLanguage } from '../../hooks/useLanguage.ts'
import { MODULE_ICONS } from '../module/meta.ts'

export const QUIZ_MODULES = ['vocabulary', 'sentences'] as const

/** Step 1: choose which units the quiz draws from (several, one, or a whole module). */
export function QuizScopePage() {
  const { locale: param } = useParams()
  const { language: preferred } = usePrefs()
  const navigate = useNavigate()
  const { locale, config, language, invalid } = useLanguage(param ?? preferred)
  const [selected, setSelected] = useState<string[]>(() => {
    const saved = readLocal(`quiz-scope:${param}`)
    return Array.isArray(saved) ? saved.filter((value): value is string => typeof value === 'string') : []
  })

  if (!param && preferred) return <Navigate replace to={`/practice/${preferred}`} />
  if (invalid) return <Navigate replace to="/languages" />
  const top = <TopBar title={<span className="lg:hidden">퀴즈</span>} />
  if (config.error) return <>{top}<LoadError retry={config.retry} /></>
  if (!config.value || !language || !locale) return <>{top}<Loading /></>

  const modules = config.value.modules.filter((module) => (QUIZ_MODULES as readonly string[]).includes(module.type))
  const allUnits = modules.flatMap((module) => module.units)
  const valid = selected.filter((id) => allUnits.some((unit) => unit.id === id))
  const count = allUnits.filter((unit) => valid.includes(unit.id)).reduce((sum, unit) => sum + unit.count, 0)
  const toggle = (ids: string[], on: boolean) => setSelected(on ? [...new Set([...valid, ...ids])] : valid.filter((id) => !ids.includes(id)))
  const next = () => {
    writeLocal(`quiz-scope:${locale}`, valid)
    navigate(`/practice/${locale}/setup?units=${valid.join(',')}`)
  }

  return <div data-module="practice">
    {top}
    <div className="hidden lg:block"><PageTitle title="퀴즈" /></div>
    <p className="mb-5 text-[17px] font-bold">어떤 단원으로 풀어 볼까요? <span className="block text-sm font-medium text-ink-2">여러 단원을 함께 고를 수 있어요.</span></p>
    {modules.map((module) => {
      const ids = module.units.map((unit) => unit.id)
      const all = ids.every((id) => valid.includes(id))
      const Icon = MODULE_ICONS[module.type]
      return <section key={module.type} data-module={module.type} className="mb-7">
        <div className="mb-3 flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-xl bg-mod text-white"><Icon size={19} strokeWidth={2.4} /></span>
          <h2 className="flex-1 text-lg font-extrabold">{module.title}</h2>
          <button type="button" aria-pressed={all} onClick={() => toggle(ids, !all)}
            className={cx('min-h-10 rounded-full border-2 px-4 text-sm font-bold', all ? 'border-primary bg-primary-soft text-primary' : 'border-line text-ink-2')}>
            {module.title} 전체</button>
        </div>
        <ul className="space-y-2">
          {module.units.map((unit) => {
            const on = valid.includes(unit.id)
            return <li key={unit.id}>
              <button type="button" role="checkbox" aria-checked={on} onClick={() => toggle([unit.id], !on)}
                className={cx('press flex w-full items-center gap-3.5 px-4 py-3 text-left', on && '!border-primary !bg-primary-soft')}>
                <span className={cx('grid size-6 shrink-0 place-items-center rounded-md border-2', on ? 'border-primary bg-primary text-white' : 'border-edge')}>{on && <Check size={15} strokeWidth={3.5} />}</span>
                <span className="min-w-0 flex-1"><span className="block truncate font-bold">{unit.title}</span>
                  <span className="text-xs font-bold text-ink-3">{[unit.group ?? unit.level, unit.topic].filter(Boolean).join(' · ')} · {unit.count}개</span></span>
              </button>
            </li>
          })}
        </ul>
      </section>
    })}
    <div className="sticky bottom-[calc(76px+env(safe-area-inset-bottom))] z-10 -mx-4 bg-bg/95 px-4 py-3 lg:bottom-0">
      <button type="button" disabled={count < 4} onClick={next} className="btn btn-primary w-full">
        {count ? count < 4 ? '항목이 4개 이상 필요해요' : `${count}개 항목으로 다음` : '단원을 선택하세요'}</button>
    </div>
  </div>
}
