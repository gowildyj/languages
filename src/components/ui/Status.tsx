import { RotateCcw } from 'lucide-react'

export function Loading() {
  return <div role="status" className="space-y-3 py-6" aria-label="불러오는 중">
    {[0, 1, 2].map((key) => <div key={key} className="h-16 animate-pulse rounded-2xl bg-surface-2" />)}
  </div>
}

export function LoadError({ retry }: { retry: () => void }) {
  return <div role="alert" className="flex flex-col items-start gap-3 rounded-2xl bg-surface p-5 text-ink-2">
    학습 자료를 불러오지 못했습니다.
    <button type="button" onClick={retry} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 font-medium text-bg"><RotateCcw size={16} />다시 시도</button>
  </div>
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return <div className="rounded-3xl border border-dashed border-line px-6 py-12 text-center">
    <p className="font-semibold">{title}</p>
    {children && <div className="mt-2 text-[15px] text-ink-2">{children}</div>}
  </div>
}
