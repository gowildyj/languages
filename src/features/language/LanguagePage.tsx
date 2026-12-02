import { ArrowRight, ChevronRight, Headphones } from 'lucide-react'
import { useCallback } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { PageHeader } from '../../components/layout/PageHeader.tsx'
import { LoadError, Loading } from '../../components/ui/Status.tsx'
import { loadCollections } from '../../core/content/load.ts'
import { useProgress } from '../../hooks/stores.ts'
import { useLanguage } from '../../hooks/useLanguage.ts'
import { useResource } from '../../hooks/useResource.ts'
import type { LanguageConfig } from '../../types/content.ts'
import { MODULE_ICONS, MODULE_TITLES } from '../module/meta.ts'

export function LanguagePage() {
  const { locale: param } = useParams()
  const { locale, config, language, invalid } = useLanguage(param)
  const { recent } = useProgress()
  const countLoader = useCallback(async (value: LanguageConfig) => Object.fromEntries(await Promise.all(value.modules.map(async (module) =>
    [module.type, (await loadCollections(module.collections)).reduce((sum, { items }) => sum + items.length, 0)] as const))), [])
  const counts = useResource(config.value, countLoader)

  if (invalid) return <Navigate replace to="/" />
  if (config.error) return <div className="pt-10"><LoadError retry={config.retry} /></div>
  if (!config.value || !language || !locale) return <div className="pt-10"><Loading /></div>
  const resume = recent?.locale === locale ? recent : undefined

  return <>
    <PageHeader back={{ to: '/', label: '홈' }} eyebrow={<span lang={locale} className="study-text">{language.nativeName}</span>}
      title={language.name} description={language.description} />

    <div className="mb-8 grid gap-3 sm:grid-cols-2">
      <Link to={`/learn/${locale}/${resume?.module ?? config.value.modules[0].type}`}
        className="group flex min-h-16 items-center gap-3 rounded-2xl bg-ink px-5 text-bg transition-transform active:scale-[0.99]">
        <span className="flex-1"><span className="block text-xs opacity-70">{resume ? '이어서 학습' : '처음 시작하기'}</span>
          <span className="block font-semibold">{MODULE_TITLES[resume?.module ?? config.value.modules[0].type]}</span></span>
        <ArrowRight size={20} className="transition-transform group-hover:translate-x-0.5" />
      </Link>
      <Link to={`/listen?locale=${locale}`} className="flex min-h-16 items-center gap-3 rounded-2xl bg-surface px-5 shadow-soft transition-transform active:scale-[0.99]">
        <Headphones size={20} className="text-accent" />
        <span className="flex-1"><span className="block text-xs text-ink-2">반복해서 듣기</span><span className="block font-semibold">집중 듣기</span></span>
        <ChevronRight size={20} className="text-ink-3" />
      </Link>
    </div>

    <h2 className="mb-3 text-[15px] font-semibold text-ink-2">학습 모듈</h2>
    <ul className="divide-y divide-line overflow-hidden rounded-3xl bg-surface shadow-soft">
      {config.value.modules.map((module) => {
        const Icon = MODULE_ICONS[module.type]
        const count = counts.value?.[module.type]
        return <li key={module.type}>
          <Link to={`/learn/${locale}/${module.type}`} className="flex min-h-[76px] items-center gap-4 px-5 py-3 transition-colors hover:bg-surface-2/60">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-accent-soft text-accent"><Icon size={21} /></span>
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline gap-2"><span className="text-[17px] font-semibold">{module.title}</span>
                {count !== undefined && <span className="text-sm text-ink-3 tabular-nums">{count}</span>}</span>
              <span className="block truncate text-sm text-ink-2">{module.description}</span>
            </span>
            <ChevronRight size={20} className="text-ink-3" />
          </Link>
        </li>
      })}
    </ul>
  </>
}
