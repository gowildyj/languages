import { X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'

/** Bottom sheet on phones, centred panel on wider screens. Native <dialog> gives focus trapping and Esc. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])
  const backdrop = (event: React.MouseEvent) => { if (event.target === event.currentTarget) onClose() }
  return <dialog ref={ref} className="sheet" aria-label={title} onClose={onClose} onClick={backdrop}>
    <div className="flex h-full items-end justify-center sm:items-center sm:p-6" onClick={backdrop}>
      <div className="sheet-panel safe-bottom max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-[28px] bg-surface text-ink sm:rounded-[28px]">
        <div className="sticky top-0 z-10 flex items-center justify-between bg-surface px-6 pt-5 pb-3">
          <h2 className="text-xl font-extrabold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="닫기" className="icon-btn -mr-2"><X size={22} /></button>
        </div>
        <div className="px-6 pb-7">{children}</div>
      </div>
    </div>
  </dialog>
}
