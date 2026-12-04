import { AudioLines, Headphones, House, Layers, Settings, Target } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { NavLink, useLocation, useSearchParams } from 'react-router-dom'
import { audio } from '../../core/audio/browser.ts'
import { usePrefs } from '../../hooks/stores.ts'
import { MiniPlayer } from '../learning/MiniPlayer.tsx'
import { cx } from '../ui/cx.ts'

/** The learning locale the current route is about, if any. */
function useRouteLocale() {
  const { pathname } = useLocation()
  const [query] = useSearchParams()
  const [page, locale] = pathname.split('/').filter(Boolean)
  if (page === 'learn' || page === 'practice' || page === 'cards') return locale
  if (page === 'listen') return query.get('locale') ?? undefined
  return undefined
}

export function Brand() {
  return <span className="flex items-center gap-2.5">
    <span aria-hidden className="grid size-9 place-items-center rounded-xl bg-primary text-on-color"><AudioLines size={20} strokeWidth={2.6} /></span>
    <span className="text-[19px] font-extrabold tracking-tight">Languages</span>
  </span>
}

export function AppShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const routeLocale = useRouteLocale()
  const { language } = usePrefs()
  const locale = routeLocale ?? language
  const immersive = /^\/practice\/[^/]+\/play/.test(pathname) || pathname.startsWith('/cards')

  // Moving to another language stops the previous language's audio.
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
    { to: locale ? `/learn/${locale}` : '/languages', label: '홈', Icon: House, match: pathname === '/' || pathname.startsWith('/learn') || pathname === '/languages' },
    { to: locale ? `/listen?locale=${locale}` : '/listen', label: '듣기', Icon: Headphones, match: pathname.startsWith('/listen') },
    { to: locale ? `/practice/${locale}` : '/languages', label: '퀴즈', Icon: Target, match: pathname.startsWith('/practice') },
    { to: '/review', label: '복습', Icon: Layers, match: pathname.startsWith('/review') },
    { to: '/settings', label: '설정', Icon: Settings, match: pathname.startsWith('/settings') },
  ]

  if (immersive) return <div data-lang={routeLocale} className="min-h-dvh bg-bg text-ink">{children}</div>

  return <div data-lang={routeLocale} className="min-h-dvh bg-bg text-ink lg:flex">
    <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2 focus:text-on-color">본문으로 건너뛰기</a>

    <aside className="sticky top-0 hidden h-dvh w-[248px] shrink-0 flex-col border-r-2 border-line px-4 py-7 lg:flex">
      <NavLink to={nav[0].to} className="mb-9 px-3"><Brand /></NavLink>
      <nav aria-label="주 메뉴" className="space-y-1.5">
        {nav.map(({ to, label, Icon, match }) => <NavLink key={label} to={to} aria-current={match ? 'page' : undefined}
          className={cx('flex min-h-12 items-center gap-3.5 rounded-2xl border-2 px-3.5 text-[15px] font-extrabold tracking-wide transition-colors',
            match ? 'border-primary/35 bg-primary-soft text-primary' : 'border-transparent text-ink-2 hover:bg-bg-2')}>
          <Icon size={22} strokeWidth={2.3} />{label}
        </NavLink>)}
      </nav>
    </aside>

    <div className="min-w-0 flex-1">
      <main id="content" className="mx-auto w-full max-w-[680px] px-4 pb-40 lg:px-8 lg:pb-28">{children}</main>
    </div>

    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 lg:left-[248px]">
      <div className="pointer-events-auto mx-auto w-full max-w-[680px] px-3 pb-2 lg:px-8 lg:pb-6">
        <MiniPlayer hideQueue={pathname.startsWith('/listen')} />
      </div>
      <nav aria-label="하단 메뉴" className="safe-bottom pointer-events-auto border-t-2 border-line bg-bg lg:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {nav.map(({ to, label, Icon, match }) => <NavLink key={label} to={to} aria-current={match ? 'page' : undefined}
            className={cx('flex min-h-[58px] flex-col items-center justify-center gap-0.5 text-[11px] font-bold', match ? 'text-primary' : 'text-ink-3')}>
            <span className={cx('grid h-8 w-11 place-items-center rounded-full transition-colors', match && 'bg-primary-soft')}><Icon size={22} strokeWidth={2.3} /></span>
            {label}
          </NavLink>)}
        </div>
      </nav>
    </div>
  </div>
}
