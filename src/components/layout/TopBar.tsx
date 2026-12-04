import { ChevronLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'

/**
 * Compact app bar: sticky on phones, static on desktop. `pinned` keeps it sticky on desktop too
 * (pages whose controls live in the bar) and adds a divider so scrolled content passes under it.
 */
export function TopBar({ back, title, left, right, pinned = false }: { back?: string; title?: ReactNode; left?: ReactNode; right?: ReactNode; pinned?: boolean }) {
  return <header className={pinned
    ? 'safe-top sticky top-0 z-30 -mx-4 border-b-2 border-line bg-bg px-4 lg:-mx-8 lg:px-8'
    : 'safe-top sticky top-0 z-30 -mx-4 bg-bg px-4 lg:static lg:-mx-8 lg:px-8 lg:pt-6'}>
    <div className="flex h-[60px] items-center gap-2">
      {back && <Link to={back} aria-label="뒤로" className="icon-btn -ml-2.5"><ChevronLeft size={26} strokeWidth={2.4} /></Link>}
      {left}
      {title && <div className="min-w-0 flex-1 truncate text-[17px] font-extrabold">{title}</div>}
      {!title && <div className="flex-1" />}
      {right}
    </div>
  </header>
}

export function PageTitle({ title, description, children }: { title: ReactNode; description?: ReactNode; children?: ReactNode }) {
  return <div className="pt-2 pb-5">
    <h1 className="text-[28px] leading-tight font-extrabold tracking-tight lg:text-[32px]">{title}</h1>
    {description && <p className="mt-1.5 text-[15px] leading-relaxed text-ink-2">{description}</p>}
    {children}
  </div>
}
