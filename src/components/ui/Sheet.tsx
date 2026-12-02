import { X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'

/** Bottom sheet on mobile, centred panel on wider screens. Uses the native <dialog> for focus trapping and Esc. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])
  return <dialog ref={ref} className="sheet" aria-label={title} onClose={onClose}
    onClick={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <div className="flex h-full items-end justify-center sm:items-center" onClick={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <div className="sheet-panel safe-bottom w-full max-w-md rounded-t-[28px] bg-surface text-ink shadow-soft sm:rounded-[28px]">
        <div className="flex items-center justify-between px-6 pt-5 pb-2">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="닫기" className="-mr-2 grid size-11 place-items-center rounded-full text-ink-2 hover:bg-surface-2"><X size={20} /></button>
        </div>
        <div className="px-6 pb-6">{children}</div>
      </div>
    </div>
  </dialog>
}
