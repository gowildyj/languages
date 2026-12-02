import { RotateCcw } from 'lucide-react'
import type { ReactNode } from 'react'

export function Loading() {
  return <div role="status" aria-label="불러오는 중" className="space-y-3 py-4">
    {[0, 1, 2].map((key) => <div key={key} className="h-20 animate-pulse rounded-[20px] bg-bg-2" />)}
  </div>
}

export function LoadError({ retry }: { retry: () => void }) {
  return <div role="alert" className="card flex flex-col items-start gap-4 p-6">
    <p className="font-semibold">학습 자료를 불러오지 못했어요.</p>
    <p className="-mt-2 text-sm text-ink-2">네트워크 연결을 확인한 뒤 다시 시도해 주세요.</p>
    <button type="button" onClick={retry} className="btn btn-ghost"><RotateCcw size={17} />다시 시도</button>
  </div>
}

export function Empty({ icon, title, children, action }: { icon?: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return <div className="flex flex-col items-center px-6 py-14 text-center">
    {icon && <div className="mb-4 grid size-16 place-items-center rounded-3xl bg-bg-2 text-ink-3">{icon}</div>}
    <p className="text-lg font-extrabold">{title}</p>
    {children && <div className="mt-1.5 max-w-xs text-[15px] leading-relaxed text-ink-2">{children}</div>}
    {action && <div className="mt-6">{action}</div>}
  </div>
}

export function ProgressBar({ value, label, className = '', tone = 'bg-primary' }: { value: number; label?: string; className?: string; tone?: string }) {
  const percent = Math.round(Math.min(1, Math.max(0, value)) * 100)
  return <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label={label}
    className={`h-3 overflow-hidden rounded-full bg-bg-2 ${className}`}>
    <div className={`h-full rounded-full transition-[width] duration-500 ${tone}`} style={{ width: `${percent}%` }} />
  </div>
}
