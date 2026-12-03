import { PartyPopper, RefreshCw, X } from 'lucide-react'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { applyUpdate, consumeJustUpdated, currentBuild, updater } from '../../core/update/app.ts'
import { versionLabel } from '../../core/update/updater.ts'

/**
 * "Updated" notice state lives at module level, not in component state: the notice must
 * show once per update and stay closed even if this component is re-mounted while navigating.
 */
let updatedPending = Boolean(consumeJustUpdated())
const closeUpdated = () => { updatedPending = false }
/** Version whose "new version" notice was dismissed with X (until the next app start). */
let dismissedVersion: string | undefined

/** Small top notice: "a new version is available" (with update) or, once, "updated". */
export function UpdateNotice() {
  const state = useSyncExternalStore(updater.subscribe, updater.get)
  const [justUpdated, setJustUpdated] = useState(updatedPending)
  const [dismissed, setDismissed] = useState(dismissedVersion)

  useEffect(() => {
    if (!justUpdated) return
    closeUpdated() // shown now; never again for this update
    const timer = setTimeout(() => setJustUpdated(false), 5000)
    return () => clearTimeout(timer)
  }, [justUpdated])

  const available = state.status === 'available' && state.latest && dismissed !== state.latest.version
  if (!available && !justUpdated) return null
  return <div className="safe-top pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-3">
    <div role="status" className="animate-pop pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-[20px] border-2 border-line bg-surface py-2 pr-2 pl-4">
      {available ? <>
        <RefreshCw size={20} strokeWidth={2.4} className="shrink-0 text-primary" />
        <p className="min-w-0 flex-1 text-[15px] leading-snug font-bold">새 버전이 있어요<span className="block text-xs font-medium text-ink-3">학습 기록은 그대로 유지돼요</span></p>
        <button type="button" onClick={applyUpdate} className="btn btn-primary !min-h-10 shrink-0 !px-4 !text-sm">업데이트</button>
        <button type="button" onClick={() => { dismissedVersion = state.latest?.version; setDismissed(dismissedVersion) }} aria-label="나중에" className="icon-btn"><X size={20} /></button>
      </> : <>
        <PartyPopper size={20} strokeWidth={2.4} className="shrink-0 text-success" />
        <p className="min-w-0 flex-1 text-[15px] leading-snug font-bold">최신 버전으로 업데이트했어요<span className="block text-xs font-medium text-ink-3">{versionLabel(currentBuild)}</span></p>
        <button type="button" onClick={() => setJustUpdated(false)} aria-label="닫기" className="icon-btn"><X size={20} /></button>
      </>}
    </div>
  </div>
}
