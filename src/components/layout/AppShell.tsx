import { BookOpen, Headphones, House, Layers } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { NavLink, useLocation, useSearchParams } from 'react-router-dom'
import { audio } from '../../core/audio/browser.ts'
import { loadCatalog } from '../../core/content/load.ts'
import { useProgress } from '../../hooks/stores.ts'
import { useResource } from '../../hooks/useResource.ts'
import { MiniPlayer } from '../learning/MiniPlayer.tsx'
import { cx } from '../ui/cx.ts'

/** The learning locale the current route is about, if any. */
function useRouteLocale() {
  const { pathname } = useLocation()
  const [query] = useSearchParams()
  const [page, locale] = pathname.split('/').filter(Boolean)
  if (page === 'learn') return locale
  if (page === 'listen') return query.get('locale') ?? undefined
  return undefined
}

const loadCatalogKey = () => loadCatalog()

export function AppShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const routeLocale = useRouteLocale()
  const { recent } = useProgress()
  const catalog = useResource('catalog', loadCatalogKey)
  const learnLocale = routeLocale ?? recent?.locale ?? catalog.value?.languages[0].locale
  const learnTo = learnLocale ? `/learn/${learnLocale}` : '/'

  // Switching to another language stops the previous language's audio.
  const previous = useRef(routeLocale)
  useEffect(() => {
    if (routeLocale && previous.current && routeLocale !== previous.current) {
      const track = audio.snapshot().track
      if (track && track.locale !== routeLocale) audio.stop()
    }
    if (routeLocale) previous.current = routeLocale
  }, [routeLocale])

  useEffect(() => { window.scrollTo(0, 0) }, [pathname])

  const nav = [
    { to: '/', label: '홈', Icon: House, match: pathname === '/' },
    { to: learnTo, label: '학습', Icon: BookOpen, match: pathname.startsWith('/learn') },
    { to: routeLocale ? `/listen?locale=${routeLocale}` : '/listen', label: '듣기', Icon: Headphones, match: pathname.startsWith('/listen') },
    { to: '/review', label: '복습', Icon: Layers, match: pathname.startsWith('/review') },
  ]

  return <div data-lang={routeLocale} className="min-h-dvh bg-bg text-ink lg:flex">
    <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-bg">본문으로 건너뛰기</a>

    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-line px-4 py-8 lg:flex">
      <NavLink to="/" className="mb-10 flex items-center gap-2.5 px-3">
        <span aria-hidden className="grid size-8 place-items-center rounded-[10px] bg-ink text-[15px] font-bold text-bg">L</span>
        <span className="text-[17px] font-bold tracking-tight">Languages</span>
      </NavLink>
      <nav aria-label="주 메뉴" className="space-y-0.5">
        {nav.map(({ to, label, Icon, match }) => <NavLink key={label} to={to} aria-current={match ? 'page' : undefined}
          className={cx('flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-medium transition-colors', match ? 'bg-surface text-ink shadow-soft' : 'text-ink-2 hover:text-ink')}>
          <Icon size={19} strokeWidth={match ? 2.2 : 1.8} />{label}
        </NavLink>)}
      </nav>
      {catalog.value && <nav aria-label="언어" className="mt-10">
        <p className="mb-2 px-3 text-xs font-semibold tracking-wide text-ink-3">언어</p>
        {catalog.value.languages.map((language) => {
          const current = pathname.startsWith(`/learn/${language.locale}`)
          return <NavLink key={language.locale} to={`/learn/${language.locale}`} data-lang={language.locale} aria-current={current ? 'page' : undefined}
            className={cx('flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px] transition-colors', current ? 'font-semibold text-ink' : 'text-ink-2 hover:text-ink')}>
            <span lang={language.locale} aria-hidden className="study-text grid size-7 place-items-center rounded-lg bg-accent-soft text-sm font-semibold text-accent">{language.mark}</span>
            {language.name}
          </NavLink>
        })}
      </nav>}
    </aside>

    <div className="min-w-0 flex-1">
      <main id="content" className="mx-auto w-full max-w-2xl px-5 pb-44 lg:px-10 lg:pb-32">{children}</main>
    </div>

    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 lg:left-64">
      <div className="pointer-events-auto mx-auto w-full max-w-2xl px-3 pb-2 lg:px-10 lg:pb-6">
        <MiniPlayer hideQueue={pathname.startsWith('/listen')} />
      </div>
      <nav aria-label="하단 메뉴" className="safe-bottom pointer-events-auto border-t border-line bg-bg/92 backdrop-blur-md lg:hidden">
        <div className="mx-auto grid max-w-md grid-cols-4">
          {nav.map(({ to, label, Icon, match }) => <NavLink key={label} to={to} aria-current={match ? 'page' : undefined}
            className={cx('flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium', match ? 'text-ink' : 'text-ink-3')}>
            <Icon size={22} strokeWidth={match ? 2.2 : 1.7} />{label}
          </NavLink>)}
        </div>
      </nav>
    </div>
  </div>
}
