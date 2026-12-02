import { Check } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { TopBar } from '../../components/layout/TopBar.tsx'
import { Segmented } from '../../components/ui/Segmented.tsx'
import { LoadError, Loading } from '../../components/ui/Status.tsx'
import { cx } from '../../components/ui/cx.ts'
import { QUIZ_KINDS, modeLabel, resolveModes } from '../../core/practice/quiz.ts'
import type { QuizKind } from '../../core/practice/quiz.ts'
import { loadQuizSetup, saveQuizSetup } from '../../core/practice/prefs.ts'
import type { QuizSetup } from '../../core/practice/prefs.ts'
import { useLanguage } from '../../hooks/useLanguage.ts'

/** Step 2: question language, question types (remembered) and length. */
export function QuizSetupPage() {
  const { locale: param } = useParams()
  const [query] = useSearchParams()
  const navigate = useNavigate()
  const { config, language, invalid } = useLanguage(param)
  const [setup, setSetup] = useState<QuizSetup>(loadQuizSetup)

  if (invalid) return <Navigate replace to="/languages" />
  const top = <TopBar back={`/practice/${param}`} title="퀴즈" />
  if (config.error) return <>{top}<LoadError retry={config.retry} /></>
  if (!config.value || !language) return <>{top}<Loading /></>

  const ids = (query.get('units') ?? '').split(',').filter(Boolean)
  const units = config.value.modules.flatMap((module) => module.units).filter((unit) => ids.includes(unit.id))
  if (!units.length) return <Navigate replace to={`/practice/${param}`} />
  const items = units.reduce((sum, unit) => sum + unit.count, 0)
  const modes = resolveModes(setup.prompt, setup.kinds)
  const toggleKind = (kind: QuizKind) => setSetup({ ...setup, kinds: setup.kinds.includes(kind) ? setup.kinds.filter((value) => value !== kind) : [...setup.kinds, kind] })
  const start = () => {
    saveQuizSetup(setup)
    navigate(`/practice/${param}/play?units=${ids.join(',')}`)
  }

  return <div data-module="practice">
    {top}
    <div className="card mb-7 flex items-center gap-3 px-4 py-3">
      <span className="min-w-0 flex-1"><span className="block text-sm text-ink-2">범위 · {items}개 항목</span>
        <span className="block truncate font-bold">{units.length === 1 ? units[0].title : `${units[0].title} 외 ${units.length - 1}개`}</span></span>
      <Link to={`/practice/${param}`} className="inline-flex min-h-10 items-center rounded-full px-3 text-sm font-bold text-primary hover:bg-primary-soft">변경</Link>
    </div>

    <section className="mb-7 space-y-2.5">
      <h2 className="text-[15px] font-bold">문제</h2>
      <Segmented label="문제 언어" value={setup.prompt} onChange={(prompt) => setSetup({ ...setup, prompt })}
        options={[{ value: 'target', label: language.name }, { value: 'korean', label: '한국어' }, { value: 'random', label: '랜덤' }]} />
    </section>

    <section className="mb-7 space-y-2.5">
      <h2 className="text-[15px] font-bold">문제 유형 <span className="font-medium text-ink-3">여러 개 선택 가능</span></h2>
      <div className="grid grid-cols-2 gap-2">
        {QUIZ_KINDS.map(({ kind, label }) => {
          const on = setup.kinds.includes(kind)
          return <button key={kind} type="button" role="checkbox" aria-checked={on} onClick={() => toggleKind(kind)}
            className={cx('press flex min-h-14 items-center gap-2.5 px-3.5 text-left text-[15px] font-bold', on && '!border-primary !bg-primary-soft text-primary')}>
            <span className={cx('grid size-6 shrink-0 place-items-center rounded-md border-2', on ? 'border-primary bg-primary text-white' : 'border-edge')}>{on && <Check size={15} strokeWidth={3.5} />}</span>{label}
          </button>
        })}
      </div>
      <div className="rounded-2xl bg-bg-2 px-4 py-3">
        <p className="mb-1 text-xs font-extrabold text-ink-3">이렇게 나와요</p>
        {modes.length ? <ul className="space-y-0.5">{modes.map((mode) => <li key={mode} className="text-[15px] font-semibold">· {modeLabel(mode, language.name)}</li>)}</ul>
          : <p className="text-[15px] font-semibold text-danger">이 조합으로는 문제를 만들 수 없어요. {setup.prompt === 'target' ? '주관식은 한국어 문제나 듣기로 골라 주세요.' : '유형을 골라 주세요.'}</p>}
      </div>
    </section>

    <section className="mb-8 space-y-2.5">
      <h2 className="text-[15px] font-bold">문제 수</h2>
      <Segmented label="문제 수" value={setup.count} onChange={(count) => setSetup({ ...setup, count })}
        options={[{ value: 10, label: '10' }, { value: 20, label: '20' }, { value: 30, label: '30' }]} />
    </section>

    <div className="sticky bottom-[calc(76px+env(safe-area-inset-bottom))] z-10 -mx-4 bg-bg/95 px-4 py-3 lg:bottom-0">
      <button type="button" disabled={!modes.length} onClick={start} className="btn btn-success w-full">시작하기</button>
    </div>
  </div>
}
