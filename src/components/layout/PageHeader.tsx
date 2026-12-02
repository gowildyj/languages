import { ChevronLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'

export function PageHeader({ back, eyebrow, title, description, lang, children }: {
  back?: { to: string; label: string }
  eyebrow?: ReactNode
  title: ReactNode
  description?: ReactNode
  lang?: string
  children?: ReactNode
}) {
  return <header className="pt-4 pb-6 lg:pt-10">
    {back && <Link to={back.to} className="-ml-2 mb-3 inline-flex min-h-11 items-center gap-1 rounded-full pr-3 pl-1 text-[15px] text-ink-2 hover:text-ink">
      <ChevronLeft size={20} />{back.label}
    </Link>}
    {eyebrow && <p className="mb-1.5 text-sm font-medium text-accent">{eyebrow}</p>}
    <h1 className="text-[28px] leading-tight font-bold tracking-tight lg:text-[34px]" lang={lang}>{title}</h1>
    {description && <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{description}</p>}
    {children}
  </header>
}
