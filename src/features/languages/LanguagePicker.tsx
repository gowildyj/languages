import { Check, ChevronRight } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Brand } from '../../components/layout/AppShell.tsx'
import { PageTitle, TopBar } from '../../components/layout/TopBar.tsx'
import { LanguageBadge } from '../../components/ui/LanguageBadge.tsx'
import { LoadError, Loading } from '../../components/ui/Status.tsx'
import { cx } from '../../components/ui/cx.ts'
import { prefsStore } from '../../core/storage/prefs.ts'
import { usePrefs } from '../../hooks/stores.ts'
import { useCatalog } from '../../hooks/useLanguage.ts'

export function LanguagePicker() {
  const catalog = useCatalog()
  const { language: current } = usePrefs()
  const navigate = useNavigate()
  return <>
    <TopBar left={<span className="lg:hidden"><Brand /></span>} />
    <PageTitle title={current ? '학습 언어 바꾸기' : '어떤 언어를 배울까요?'} description="언제든 다른 언어로 바꿀 수 있어요. 학습 기록은 언어별로 그대로 남아요." />
    {catalog.error ? <LoadError retry={catalog.retry} /> : !catalog.value ? <Loading /> :
      <ul className="space-y-3">
        {catalog.value.languages.map((language) => {
          const selected = language.locale === current
          return <li key={language.locale}>
            <button type="button" onClick={() => { prefsStore.set({ language: language.locale }); navigate(`/learn/${language.locale}`) }}
              className={cx('press flex w-full items-center gap-4 p-4 text-left', selected && '!border-primary !bg-primary-soft')}>
              <LanguageBadge language={language} size="lg" />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline gap-2">
                  <span className="text-lg font-extrabold">{language.name}</span>
                  <span lang={language.locale} className="study-text truncate text-[15px] text-ink-3">{language.nativeName}</span>
                </span>
                <span className="mt-0.5 block text-sm text-ink-2">{language.description}</span>
              </span>
              {selected ? <span className="grid size-8 place-items-center rounded-full bg-primary text-white"><Check size={18} strokeWidth={3} /></span>
                : <ChevronRight size={22} className="text-ink-3" />}
            </button>
          </li>
        })}
      </ul>}
  </>
}
