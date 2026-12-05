import { CalendarCheck, ChevronRight, Flame } from 'lucide-react'
import { Link } from 'react-router-dom'
import { dueIds } from '../../hooks/useReview.ts'
import { dayKey, languageDays, languageOf, streak, studiedIn } from '../../core/progress/store.ts'
import type { Locale } from '../../types/content.ts'
import { usePrefs, useProgress } from '../../hooks/stores.ts'
import { cx } from '../../components/ui/cx.ts'

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

function Ring({ value }: { value: number }) {
  const radius = 30
  const length = 2 * Math.PI * radius
  return <svg viewBox="0 0 72 72" className="size-[76px] -rotate-90" aria-hidden>
    <circle cx="36" cy="36" r={radius} fill="none" strokeWidth="8" className="stroke-line" />
    <circle cx="36" cy="36" r={radius} fill="none" strokeWidth="8" strokeLinecap="round" className={value >= 1 ? 'stroke-success' : 'stroke-primary'}
      strokeDasharray={length} strokeDashoffset={length * (1 - Math.min(1, value))} style={{ transition: 'stroke-dashoffset 0.6s ease' }} />
  </svg>
}

/**
 * One language's day: items of that language studied today against the goal (letters excluded),
 * its streak and its last seven days. Studying Chinese does not fill Spanish's ring.
 */
export function DailyGoal({ locale }: { locale: Locale }) {
  const progressState = useProgress()
  const { studied } = progressState
  const { dailyGoal } = usePrefs()
  const lang = languageOf(locale)
  const due = dueIds(progressState).filter((id) => languageOf(id) === lang).length
  const today = studiedIn(studied, lang).length
  const days = languageDays(progressState.days, studied, lang)
  const run = streak(days)
  const week = Array.from({ length: 7 }, (_, index) => {
    const date = new Date()
    date.setDate(date.getDate() - (6 - index))
    return { label: WEEKDAYS[date.getDay()], active: (days[dayKey(date)] ?? 0) > 0, today: index === 6 }
  })
  const done = today >= dailyGoal
  return <section aria-label="오늘의 목표" className="card p-5">
    <div className="flex items-center gap-4">
      <div className="relative shrink-0">
        <Ring value={today / dailyGoal} />
        <span className="absolute inset-0 flex flex-col items-center justify-center leading-none tabular-nums" aria-label={`오늘 ${today}개 학습, 목표 ${dailyGoal}개`}>
          <span className={cx('text-lg font-extrabold', done && 'text-success')}>{today}</span>
          <span className="mt-0.5 text-[11px] font-bold text-ink-3">/{dailyGoal}</span>
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[17px] font-extrabold">{done ? '오늘 목표 달성!' : '오늘의 학습 목표'}</p>
        <p className="mt-0.5 text-sm text-ink-2 tabular-nums">{!done ? `${dailyGoal}개 중 ${today}개 학습했어요` : today > dailyGoal ? `목표보다 ${today - dailyGoal}개 더 학습했어요` : `오늘 ${today}개 학습했어요. 더 해도 계속 세요.`}</p>
      </div>
      <div className={cx('flex shrink-0 flex-col items-center rounded-2xl px-3 py-2', run ? 'text-streak' : 'text-ink-3')} aria-label={`연속 학습 ${run}일`}>
        <Flame size={26} strokeWidth={2.4} fill={run ? 'currentColor' : 'none'} />
        <span className="text-[15px] font-extrabold tabular-nums">{run}일</span>
      </div>
    </div>
    <ol className="mt-4 grid grid-cols-7 gap-1 border-t-2 border-line pt-4" aria-label="최근 7일">
      {week.map((day, index) => <li key={index} className="flex flex-col items-center gap-1.5">
        <span className={cx('text-xs font-bold', day.today ? 'text-ink' : 'text-ink-3')}>{day.label}</span>
        <span aria-label={day.active ? '학습함' : '학습 안 함'}
          className={cx('grid size-7 place-items-center rounded-full', day.active ? 'bg-streak text-on-color' : 'bg-line', day.today && !day.active && 'ring-2 ring-edge')}>
          {day.active && <Flame size={14} fill="currentColor" strokeWidth={0} />}
        </span>
      </li>)}
    </ol>
    {due > 0 && <Link to="/review" className="mt-4 -mb-2 flex min-h-12 items-center gap-3 border-t-2 border-line pt-2">
      <CalendarCheck size={22} strokeWidth={2.3} className="text-primary" />
      <span className="flex-1 font-bold">오늘 복습할 항목 <span className="text-primary tabular-nums">{due}개</span></span>
      <ChevronRight size={20} className="text-ink-3" />
    </Link>}
  </section>
}
