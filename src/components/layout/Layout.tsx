import { AudioLines, BookOpen, ChevronRight, Headphones, House, Layers3 } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import type { ReactNode } from 'react'
import type { Catalog } from '../../types/content.ts'

export function Layout({ children, catalog, locale }: { children: ReactNode; catalog?: Catalog; locale?: string }) {
  const learning = locale ? `/learn/${locale}` : '/'
  const nav = [
    { to: '/', label: '홈', Icon: House },
    { to: learning, label: '학습', Icon: BookOpen },
    { to: '/listen', label: '듣기', Icon: Headphones },
    { to: '/review', label: '복습', Icon: Layers3 },
  ]
  return <div className="shell">
    <aside className="sidebar">
      <NavLink to="/" className="brand">
        <span className="brand-mark"><AudioLines size={23} /></span>
        <span>Languages<small>나의 언어 학습</small></span>
      </NavLink>
      <nav className="navigation" aria-label="주 탐색">
        {nav.filter(({ label }) => label !== '학습' || locale).map(({ to, label, Icon }) =>
          <NavLink key={label} to={to} end={to === '/'}><Icon size={19} /><span>{label}</span></NavLink>)}
      </nav>
      {catalog && <nav className="language-nav" aria-label="언어">
        <p>나의 언어</p>
        {catalog.languages.map((language) => <NavLink key={language.locale} to={`/learn/${language.locale}`}>
          <span className={`tiny-glyph ${language.locale}`}>{language.mark}</span>{language.name}<ChevronRight size={15} />
        </NavLink>)}
      </nav>}
    </aside>
    <main id="content">{children}</main>
  </div>
}
