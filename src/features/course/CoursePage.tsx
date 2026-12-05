import { ChevronDown, ChevronRight } from 'lucide-react'
import { useEffect } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { TopBar } from '../../components/layout/TopBar.tsx'
import { LanguageFlag } from '../../components/ui/LanguageFlag.tsx'
import { LoadError, Loading } from '../../components/ui/Status.tsx'
import { prefsStore } from '../../core/storage/prefs.ts'
import { useProgress } from '../../hooks/stores.ts'
import { unitMatcher, unitProgress, useLanguage } from '../../hooks/useLanguage.ts'
import type { ModuleType } from '../../types/content.ts'
import { MODULE_ICONS } from '../module/meta.ts'
import { SituationThemes } from '../themes/SituationThemes.tsx'
import { DailyGoal } from './DailyGoal.tsx'

export function CoursePage() {
  const { locale: param } = useParams()
  const { locale, config, language, invalid } = useLanguage(param)
  const { recent, heard, marks } = useProgress()

  useEffect(() => { if (locale && !invalid) prefsStore.set({ language: locale }) }, [locale, invalid])

  if (invalid) return <Navigate replace to="/languages" />
  const top = <TopBar left={language && <Link to="/languages" aria-label={`학습 언어: ${language.name}. 바꾸기`}
    className="-ml-1 inline-flex min-h-11 items-center gap-3 rounded-full py-1 pr-3 pl-1.5 hover:bg-bg-2">
    <LanguageFlag language={language} size="sm" />
    <span className="text-[17px] font-extrabold">{language.name}</span>
    <ChevronDown size={18} strokeWidth={2.6} className="text-ink-3" />
  </Link>} />
  if (config.error) return <>{top}<LoadError retry={config.retry} /></>
  if (!config.value || !language || !locale) return <>{top}<Loading /></>

  const heardSet = new Set(heard)
  const stats = (type: ModuleType) => (config.value?.modules.find((module) => module.type === type)?.units ?? [])
    .map((unit) => unitProgress(unit, heardSet))
    .reduce((sum, value) => ({ learned: sum.learned + value.learned, total: sum.total + value.total }), { learned: 0, total: 0 })
  // Everything except letters; grammar examples listed again under sentences count once.
  const counted = config.value.modules.filter((module) => module.type !== 'alphabet').flatMap((module) => module.units).filter((unit) => unit.derived?.kind !== 'grammar')
  const overall = counted.map((unit) => unitProgress(unit, heardSet)).reduce((sum, value) => ({ learned: sum.learned + value.learned, total: sum.total + value.total }), { learned: 0, total: 0 })
  const matchers = counted.map(unitMatcher)
  const known = Object.keys(marks).filter((id) => marks[id] === 'known' && matchers.some((matches) => matches(id))).length
  const modules = config.value.modules
  const resume = modules.find((module) => recent?.locale === locale && module.type === recent.module)
  const next = resume ?? modules.find((module) => module.type !== 'alphabet' && stats(module.type).learned < stats(module.type).total) ?? modules[0]
  const nextStats = stats(next.type)
  const NextIcon = MODULE_ICONS[next.type]
  const QuizIcon = MODULE_ICONS.practice
  const ListenIcon = MODULE_ICONS.listening

  return <>
    {top}
    <div className="space-y-4 pt-1">
      <Link to={`/learn/${locale}/${next.type}`} data-module={next.type}
        className="group relative block overflow-hidden rounded-[24px] bg-mod p-5 text-on-mod tile-press">
        <NextIcon aria-hidden size={88} strokeWidth={1.8} className="absolute top-5 right-5 text-on-mod/20" />
        <p className="text-sm font-bold text-on-mod/80">{resume ? '이어서 학습' : '다음 학습'}</p>
        <p className="mt-1 text-[26px] leading-tight font-extrabold">{next.title}</p>
        <p className="mt-1 text-[15px] text-on-mod/85">{next.description}</p>
        <div className="mt-5 flex items-center gap-3">
          <span className="inline-flex min-h-11 items-center rounded-2xl bg-surface px-5 text-[15px] font-extrabold text-mod-ink">{resume ? '계속하기' : '시작하기'}</span>
          {nextStats.total > 0 && <span className="text-sm font-semibold text-on-mod/85 tabular-nums">{nextStats.learned} / {nextStats.total} 학습</span>}
        </div>
      </Link>

      <DailyGoal locale={locale} />
    </div>

    <div className="mt-9 mb-3 flex items-baseline gap-3">
      <h2 className="flex-1 text-xl font-extrabold">학습</h2>
      <p className="text-sm font-bold text-ink-2 tabular-nums" aria-label={`전체 ${overall.total}개 중 ${overall.learned}개 학습, ${known}개 알아요`}>
        학습 <span className="text-ink">{overall.learned.toLocaleString()}</span> / {overall.total.toLocaleString()} · 알아요 <span className="text-success">{known.toLocaleString()}</span>
      </p>
    </div>
    <ul className="grid grid-cols-2 gap-3">
      {modules.map((module) => {
        const Icon = MODULE_ICONS[module.type]
        const s = stats(module.type)
        return <li key={module.type} data-module={module.type}>
          <Link to={`/learn/${locale}/${module.type}`}
            className="flex h-full min-h-[140px] flex-col rounded-[22px] bg-mod p-4 text-on-mod tile-press">
            <span className="grid size-11 place-items-center rounded-2xl bg-on-mod/20"><Icon size={23} strokeWidth={2.3} /></span>
            <span className="mt-auto pt-4 text-[18px] leading-tight font-extrabold">{module.title}</span>
            <span className="mt-2 flex items-center gap-2">
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-black/15"><span className="block h-full rounded-full bg-on-mod" style={{ width: `${s.total ? (s.learned / s.total) * 100 : 0}%` }} /></span>
              <span className="text-xs font-bold text-on-mod/90 tabular-nums">{s.learned}/{s.total || '–'}</span>
            </span>
          </Link>
        </li>
      })}
      <li data-module="practice">
        <Link to={`/practice/${locale}`} className="flex h-full min-h-[140px] flex-col rounded-[22px] bg-mod p-4 text-on-mod tile-press">
          <span className="grid size-11 place-items-center rounded-2xl bg-on-mod/20"><QuizIcon size={23} strokeWidth={2.3} /></span>
          <span className="mt-auto pt-4 text-[18px] leading-tight font-extrabold">퀴즈</span>
          <span className="mt-2 text-xs font-bold text-on-mod/90">듣기 · 읽기 · 쓰기</span>
        </Link>
      </li>
    </ul>

    <SituationThemes locale={locale} units={modules.flatMap((module) => module.units)} learned={heardSet} />

    <Link to={`/listen?locale=${locale}`} data-module="listening" className="press mt-6 flex items-center gap-4 p-4">
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-mod text-on-mod"><ListenIcon size={24} strokeWidth={2.3} /></span>
      <span className="min-w-0 flex-1"><span className="block text-[17px] font-extrabold">집중 듣기</span><span className="block text-sm text-ink-2">단원 전체를 원하는 만큼 반복해서 듣기</span></span>
      <ChevronRight size={22} className="text-ink-3" />
    </Link>
  </>
}
