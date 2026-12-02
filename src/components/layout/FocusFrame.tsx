import { X } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'
import { audio } from '../../core/audio/browser.ts'
import { cx } from '../ui/cx.ts'

/** Full-screen frame for focus modes (flashcards, quiz): close button, optional progress, no tab bar. */
export function FocusFrame({ close, top, children, fixed = false }: { close: string; top?: ReactNode; children: ReactNode; fixed?: boolean }) {
  return <div className={cx('mx-auto flex w-full max-w-xl flex-col px-4', fixed ? 'h-dvh overflow-hidden' : 'min-h-dvh')}>
    <header className="safe-top flex h-16 shrink-0 items-center gap-3">
      <Link to={close} aria-label="닫기" onClick={() => audio.stop()} className="icon-btn -ml-2"><X size={26} strokeWidth={2.4} /></Link>
      {top}
    </header>
    <main id="content" className="flex min-h-0 flex-1 flex-col">{children}</main>
  </div>
}

export function FocusFooter({ children }: { children: ReactNode }) {
  return <div className="safe-bottom -mx-4 mt-4 shrink-0 border-t-2 border-line bg-bg px-4 pt-4 pb-4">{children}</div>
}
