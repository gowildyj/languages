import { Check } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { TopBar } from '../../components/layout/TopBar.tsx'
import { Segmented } from '../../components/ui/Segmented.tsx'
import { LoadError, Loading } from '../../components/ui/Status.tsx'
import { cx } from '../../components/ui/cx.ts'
import { QUIZ_KINDS, QUIZ_COUNTS, isWritten, modeLabel, resolveModes } from '../../core/practice/quiz.ts'
import type { QuizKind } from '../../core/practice/quiz.ts'
import { loadQuizSetup, saveQuizSetup } from '../../core/practice/prefs.ts'
import type { QuizSetup } from '../../core/practice/prefs.ts'
import { useLanguage } from '../../hooks/useLanguage.ts'
import { useProgress } from '../../hooks/stores.ts'
import { REVIEW_TITLES, isReviewKind, reviewIdsIn } from '../../hooks/useReview.ts'
import type { ReviewKind } from '../../hooks/useReview.ts'
import { unitLabel } from '../module/meta.ts'

/** Step 2: question language, question types (remembered) and length. */
export function QuizSetupPage() {
  const { locale: param } = useParams()
  const [query] = useSearchParams()
  const navigate = useNavigate()
  const { config, language, invalid } = useLanguage(param)
  const [setup, setSetup] = useState<QuizSetup>(loadQuizSetup)
  const progress = useProgress()

  if (invalid) return <Navigate replace to="/languages" />
  const top = <TopBar back={`/practice/${param}`} title="퀴즈" />
  if (config.error) return <>{top}<LoadError retry={config.retry} /></>
  if (!config.value || !language) return <>{top}<Loading /></>

  const reviewKind = isReviewKind(query.get('review')) ? query.get('review') as ReviewKind : undefined
  const ids = reviewKind ? [] : (query.get('units') ?? '').split(',').filter(Boolean)
  const units = config.value.modules.flatMap((module) => module.units).filter((unit) => ids.includes(unit.id))
  if (!reviewKind && !units.length) return <Navigate replace to={`/practice/${param}`} />
  const items = reviewKind ? reviewIdsIn(config.value, progress, reviewKind).length : units.reduce((sum, unit) => sum + unit.count, 0)
  const scopeTitle = reviewKind ? `복습 · ${REVIEW_TITLES[reviewKind]}` : units.length === 1 ? unitLabel(units[0]) : `${unitLabel(units[0])} 외 ${units.length - 1}개`
  const modes = resolveModes(setup.prompt, setup.kinds)
  const hasChineseWritten = language.locale.startsWith('zh') && modes.some(isWritten)
  const toggleKind = (kind: QuizKind) => setSetup({ ...setup, kinds: setup.kinds.includes(kind) ? setup.kinds.filter((value) => value !== kind) : [...setup.kinds, kind] })
  const start = () => {
    saveQuizSetup(setup)
    navigate(reviewKind ? `/practice/${param}/play?review=${reviewKind}` : `/practice/${param}/play?units=${ids.join(',')}`)
  }

  return <div data-module="practice">
    {top}
    <div className="card mb-7 flex items-center gap-3 px-4 py-3">
      <span className="min-w-0 flex-1"><span className="block text-sm text-ink-2">범위 · {items}개 항목</span>
        <span className="block truncate font-bold">{scopeTitle}</span></span>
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
            <span className={cx('grid size-6 shrink-0 place-items-center rounded-md border-2', on ? 'border-primary bg-primary text-on-color' : 'border-edge')}>{on && <Check size={15} strokeWidth={3.5} />}</span>{label}
          </button>
        })}
      </div>
      <div className="rounded-2xl bg-bg-2 px-4 py-3">
        <p className="mb-1 text-xs font-extrabold text-ink-3">이렇게 나와요</p>
        {modes.length ? <ul className="space-y-0.5">{modes.map((mode) => <li key={mode} className="text-[15px] font-semibold">· {modeLabel(mode, language.name)}</li>)}</ul>
          : <p className="text-[15px] font-semibold text-danger">이 조합으로는 문제를 만들 수 없어요. {setup.prompt === 'target' ? '주관식은 한국어 문제나 듣기로 골라 주세요.' : '유형을 골라 주세요.'}</p>}
      </div>
    </section>

    {hasChineseWritten && <section className="mb-7 space-y-2.5">
      <h2 className="text-[15px] font-bold">중국어 답안 입력</h2>
      <Segmented label="중국어 답안 입력" value={setup.chineseAnswer} onChange={(chineseAnswer) => setSetup({ ...setup, chineseAnswer })}
        options={[{ value: 'hanzi', label: '한자만' }, { value: 'either', label: '한자·병음' }]} />
      <p className="text-sm text-ink-2">정답을 입력하면 자동 채점해요. 한자 선택 중에는 채점하지 않아요. 설정은 이 기기에 기억해요.</p>
    </section>}
    <section className="mb-8 space-y-2.5">
      <h2 className="text-[15px] font-bold">문제 수</h2>
      <div role="radiogroup" aria-label="문제 수" className="grid grid-cols-3 gap-2 rounded-2xl bg-bg-2 p-1">
        {QUIZ_COUNTS.map(count => <button key={count} type="button" role="radio" aria-checked={setup.count === count} onClick={() => setSetup({ ...setup, count })}
          className={cx('min-h-11 rounded-xl border-2 text-[15px] font-bold tabular-nums', setup.count === count ? 'border-line bg-surface text-primary' : 'border-transparent text-ink-2')}>{count === 'all' ? '전체' : count}</button>)}
      </div>
      <p className="text-sm text-ink-2">아직 풀지 않은 문제부터 출제해요. 전체는 선택한 범위의 모든 출제 가능한 항목이에요.</p>
    </section>

    <div className="sticky bottom-[calc(60px+env(safe-area-inset-bottom))] z-10 -mx-4 border-t-2 border-line bg-bg px-4 py-3 lg:bottom-0 lg:-mx-8 lg:px-8">
      <button type="button" disabled={!modes.length || !items} onClick={start} className="btn btn-success w-full">{items ? "시작하기" : "복습할 항목이 없어요"}</button>
    </div>
  </div>
}
