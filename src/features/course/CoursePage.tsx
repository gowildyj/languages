import { ChevronDown, ChevronRight } from 'lucide-react'
import { useEffect } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { TopBar } from '../../components/layout/TopBar.tsx'
import { LanguageFlag } from '../../components/ui/LanguageFlag.tsx'
import { LoadError, Loading } from '../../components/ui/Status.tsx'
import { prefsStore } from '../../core/storage/prefs.ts'
import { useProgress } from '../../hooks/stores.ts'
import { unitProgress, useLanguage } from '../../hooks/useLanguage.ts'
import type { ModuleType } from '../../types/content.ts'
import { MODULE_ICONS } from '../module/meta.ts'
import { DailyGoal } from './DailyGoal.tsx'

export function CoursePage() {
  const { locale: param } = useParams()
  const { locale, config, language, invalid } = useLanguage(param)
  const { recent, heard } = useProgress()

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
    .map((unit) => unitProgress(unit.id, unit.count, heardSet))
    .reduce((sum, value) => ({ heard: sum.heard + value.heard, total: sum.total + value.total }), { heard: 0, total: 0 })
  const modules = config.value.modules
  const resume = modules.find((module) => recent?.locale === locale && module.type === recent.module)
  const next = resume ?? modules.find((module) => module.type !== 'alphabet' && stats(module.type).heard < stats(module.type).total) ?? modules[0]
  const nextStats = stats(next.type)
  const NextIcon = MODULE_ICONS[next.type]
  const QuizIcon = MODULE_ICONS.practice
  const ListenIcon = MODULE_ICONS.listening

  return <>
    {top}
    <div className="space-y-4 pt-1">
      <Link to={`/learn/${locale}/${next.type}`} data-module={next.type}
        className="group relative block overflow-hidden rounded-[24px] border-b-[5px] border-[var(--mod-edge)] bg-mod p-5 text-white transition-transform active:translate-y-0.5 active:border-b-[3px]">
        <NextIcon aria-hidden size={88} strokeWidth={1.8} className="absolute top-5 right-5 text-white/20" />
        <p className="text-sm font-bold text-white/80">{resume ? '이어서 학습' : '다음 학습'}</p>
        <p className="mt-1 text-[26px] leading-tight font-extrabold">{next.title}</p>
        <p className="mt-1 text-[15px] text-white/85">{next.description}</p>
        <div className="mt-5 flex items-center gap-3">
          <span className="inline-flex min-h-11 items-center rounded-2xl bg-white px-5 text-[15px] font-extrabold text-mod">{resume ? '계속하기' : '시작하기'}</span>
          {nextStats.total > 0 && <span className="text-sm font-semibold text-white/85 tabular-nums">{nextStats.heard} / {nextStats.total} 들음</span>}
        </div>
      </Link>

      <DailyGoal />
    </div>

    <h2 className="mt-9 mb-3 text-xl font-extrabold">학습</h2>
    <ul className="grid grid-cols-2 gap-3">
      {modules.map((module) => {
        const Icon = MODULE_ICONS[module.type]
        const s = stats(module.type)
        return <li key={module.type} data-module={module.type}>
          <Link to={`/learn/${locale}/${module.type}`}
            className="flex h-full min-h-[140px] flex-col rounded-[22px] border-b-[5px] border-[var(--mod-edge)] bg-mod p-4 text-white transition-transform active:translate-y-0.5 active:border-b-[3px]">
            <span className="grid size-11 place-items-center rounded-2xl bg-white/20"><Icon size={23} strokeWidth={2.3} /></span>
            <span className="mt-auto pt-4 text-[18px] leading-tight font-extrabold">{module.title}</span>
            <span className="mt-2 flex items-center gap-2">
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-black/15"><span className="block h-full rounded-full bg-white" style={{ width: `${s.total ? (s.heard / s.total) * 100 : 0}%` }} /></span>
              <span className="text-xs font-bold text-white/90 tabular-nums">{s.heard}/{s.total || '–'}</span>
            </span>
          </Link>
        </li>
      })}
      <li data-module="practice">
        <Link to={`/practice/${locale}`} className="flex h-full min-h-[140px] flex-col rounded-[22px] border-b-[5px] border-[var(--mod-edge)] bg-mod p-4 text-white transition-transform active:translate-y-0.5 active:border-b-[3px]">
          <span className="grid size-11 place-items-center rounded-2xl bg-white/20"><QuizIcon size={23} strokeWidth={2.3} /></span>
          <span className="mt-auto pt-4 text-[18px] leading-tight font-extrabold">퀴즈</span>
          <span className="mt-2 text-xs font-bold text-white/90">듣기 · 읽기 · 쓰기</span>
        </Link>
      </li>
    </ul>

    <Link to={`/listen?locale=${locale}`} data-module="listening" className="press mt-6 flex items-center gap-4 p-4">
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-mod text-white"><ListenIcon size={24} strokeWidth={2.3} /></span>
      <span className="min-w-0 flex-1"><span className="block text-[17px] font-extrabold">집중 듣기</span><span className="block text-sm text-ink-2">단원 전체를 원하는 만큼 반복해서 듣기</span></span>
      <ChevronRight size={22} className="text-ink-3" />
    </Link>
  </>
}
