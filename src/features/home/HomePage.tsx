import { ArrowRight, Headphones } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AudioButton } from '../../components/learning/AudioButton.tsx'
import { LoadError, Loading } from '../../components/ui/Status.tsx'
import type { Recent } from '../../core/progress/store.ts'
import { useProgress } from '../../hooks/stores.ts'
import { useCatalog } from '../../hooks/useLanguage.ts'
import type { Language } from '../../types/content.ts'
import { MODULE_TITLES } from '../module/meta.ts'

function greetingLine() {
  const hour = new Date().getHours()
  return hour < 5 ? '조용한 밤이에요' : hour < 12 ? '좋은 아침이에요' : hour < 18 ? '좋은 오후예요' : '좋은 저녁이에요'
}

function ResumeCard({ recent, language, kind }: { recent: Recent; language: Language; kind: 'learn' | 'listen' }) {
  const to = kind === 'learn' ? `/learn/${recent.locale}/${recent.module}` : `/listen?locale=${recent.locale}&module=${recent.module}`
  return <Link to={to} data-lang={recent.locale}
    className="group flex min-h-20 items-center gap-4 rounded-3xl bg-surface p-4 pr-5 shadow-soft transition-transform active:scale-[0.99]">
    <span aria-hidden lang={recent.locale} className="study-text grid size-12 shrink-0 place-items-center rounded-2xl bg-accent-soft text-xl font-semibold text-accent">
      {kind === 'listen' ? <Headphones size={22} /> : language.mark}
    </span>
    <span className="min-w-0 flex-1">
      <span className="block text-sm text-ink-2">{kind === 'learn' ? '이어서 학습' : '이어서 듣기'}</span>
      <span className="block truncate text-[17px] font-semibold">{language.name} · {MODULE_TITLES[recent.module]}</span>
    </span>
    <ArrowRight size={20} className="text-ink-3 transition-transform group-hover:translate-x-0.5" />
  </Link>
}

export function HomePage() {
  const catalog = useCatalog()
  const { recent, listening } = useProgress()
  if (catalog.error) return <div className="pt-10"><LoadError retry={catalog.retry} /></div>
  if (!catalog.value) return <div className="pt-10"><Loading /></div>
  const languages = catalog.value.languages
  const find = (locale?: string) => languages.find((language) => language.locale === locale)
  const recentLanguage = find(recent?.locale)
  const listeningLanguage = find(listening?.locale)

  return <>
    <header className="pt-10 pb-8 lg:pt-16">
      <p className="text-[15px] font-medium text-ink-2">{greetingLine()}</p>
      <h1 className="mt-1 text-[30px] leading-[1.2] font-bold tracking-tight lg:text-[38px]">오늘은 귀부터,<br />한 문장씩.</h1>
    </header>

    {(recentLanguage || listeningLanguage) && <section aria-label="최근 학습" className="mb-10 grid gap-3 sm:grid-cols-2">
      {recent && recentLanguage && <ResumeCard recent={recent} language={recentLanguage} kind="learn" />}
      {listening && listeningLanguage && <ResumeCard recent={listening} language={listeningLanguage} kind="listen" />}
    </section>}

    <section aria-labelledby="languages-title">
      <h2 id="languages-title" className="mb-3 text-[15px] font-semibold text-ink-2">학습 언어</h2>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {languages.map((language) => <li key={language.locale} data-lang={language.locale}
          className="relative flex flex-col rounded-3xl bg-surface p-5 shadow-soft transition-transform has-[a:active]:scale-[0.99]">
          <div className="flex items-start justify-between">
            <span aria-hidden lang={language.locale} className="study-text text-[44px] leading-none font-semibold text-accent">{language.mark}</span>
            <span lang={language.locale} className="study-text text-sm text-ink-3">{language.nativeName}</span>
          </div>
          <Link to={`/learn/${language.locale}`} className="mt-5 text-xl font-bold tracking-tight after:absolute after:inset-0 after:rounded-3xl after:content-['']">
            {language.name}
          </Link>
          <p className="mt-1 text-sm leading-relaxed text-ink-2">{language.description}</p>
          <div className="relative z-10 mt-4 flex items-center gap-1 border-t border-line pt-3">
            <div className="min-w-0 flex-1">
              <p lang={language.locale} className="study-text truncate text-[17px] font-medium">{language.greeting.text}</p>
              <p className="text-xs text-ink-3">{language.greeting.translation}</p>
            </div>
            <AudioButton track={{ id: `greeting-${language.locale}`, locale: language.locale, text: language.greeting.text, translation: language.greeting.translation }} />
          </div>
        </li>)}
      </ul>
    </section>
  </>
}
