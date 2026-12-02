import { useSyncExternalStore } from 'react'
import { applyUpdate, currentBuild, updater } from '../../core/update/app.ts'
import { versionLabel } from '../../core/update/updater.ts'

export function AppVersion() {
  const state = useSyncExternalStore(updater.subscribe, updater.get)
  const message = {
    idle: undefined,
    checking: '확인 중…',
    latest: '최신 버전을 사용하고 있어요.',
    available: state.latest ? `새 버전이 있어요 (${versionLabel(state.latest)} 배포)` : '새 버전이 있어요',
    error: '확인하지 못했어요. 인터넷 연결을 확인해 주세요.',
  }[state.status]
  return <div>
    <div className="flex items-center gap-3">
      <span className="min-w-0 flex-1"><span className="block text-sm text-ink-2">현재 버전</span><span className="block text-[15px] font-bold tabular-nums">{versionLabel(currentBuild)}</span></span>
      {state.status === 'available'
        ? <button type="button" onClick={applyUpdate} className="btn btn-primary !min-h-11 !text-sm">지금 업데이트</button>
        : <button type="button" disabled={state.status === 'checking'} onClick={() => void updater.check()} className="btn btn-ghost !min-h-11 !text-sm">업데이트 확인</button>}
    </div>
    {message && <p role="status" className={state.status === 'available' ? 'mt-2 text-sm font-bold text-primary' : state.status === 'error' ? 'mt-2 text-sm font-bold text-danger' : 'mt-2 text-sm text-ink-2'}>{message}</p>}
    <p className="mt-3 text-[13px] leading-relaxed text-ink-3">홈 화면에 추가한 앱은 다시 열 때 새 버전을 확인하고 알려 드려요. 업데이트해도 학습 기록과 설정은 그대로 남아요.</p>
  </div>
}
