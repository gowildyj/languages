import { CircleAlert, CircleCheck, ExternalLink, RefreshCw } from 'lucide-react'
import { useState, useSyncExternalStore } from 'react'
import { sync } from '../../core/sync/controller.ts'

/** Pre-filled "new token" page: classic token limited to the gist scope. */
const TOKEN_URL = 'https://github.com/settings/tokens/new?scopes=gist&description=Languages%20%ED%95%99%EC%8A%B5%20%EB%8F%99%EA%B8%B0%ED%99%94'

function ago(time?: number) {
  if (!time) return '아직 없음'
  const minutes = Math.round((Date.now() - time) / 60000)
  if (minutes < 1) return '방금'
  if (minutes < 60) return `${minutes}분 전`
  const hours = Math.round(minutes / 60)
  return hours < 24 ? `${hours}시간 전` : `${Math.round(hours / 24)}일 전`
}

export function SyncSettings() {
  const state = useSyncExternalStore(sync.subscribe, sync.get)
  const [token, setToken] = useState('')
  const [busy, setBusy] = useState(false)

  if (state.configured) return <div>
    <div className="flex items-center gap-3">
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 font-bold">
          {state.status === 'error' ? <CircleAlert size={17} className="text-danger" /> : <CircleCheck size={17} className="text-success" />}
          {state.status === 'syncing' ? '동기화 중…' : state.status === 'error' ? '동기화 실패' : '동기화 켜짐'}
        </span>
        <span className="block text-sm text-ink-2">마지막 동기화: {ago(state.lastSync)}</span>
      </span>
      <button type="button" disabled={state.status === 'syncing'} onClick={() => void sync.now()} className="btn btn-ghost !min-h-11 !text-sm">
        <RefreshCw size={16} className={state.status === 'syncing' ? 'animate-spin' : undefined} />지금 동기화</button>
    </div>
    {state.error && <p role="alert" className="mt-2 text-sm font-bold text-danger">{state.error}</p>}
    <p className="mt-3 text-[13px] leading-relaxed text-ink-3">앱을 열 때, 다시 돌아올 때, 학습 기록이 바뀐 뒤 잠시 후에 자동으로 동기화돼요.</p>
    <button type="button" onClick={() => { if (confirm('이 기기에서 동기화를 끌까요? 이 기기의 학습 기록과 GitHub에 저장된 기록은 그대로 남아요.')) sync.disconnect() }}
      className="mt-2 inline-flex min-h-11 items-center rounded-full px-1 text-sm font-bold text-danger">이 기기 동기화 끄기</button>
  </div>

  const connect = async () => {
    setBusy(true)
    try { await sync.connect(token); setToken('') } catch { /* error is shown from state */ } finally { setBusy(false) }
  }
  return <div>
    <p className="text-[15px] leading-relaxed text-ink-2">즐겨찾기, 아는/모르는 표시, 학습 기록을 내 GitHub 계정의 <b className="text-ink">비공개 Gist</b>에 저장해서 기기끼리 맞춰요. 기기마다 같은 토큰을 한 번 입력하면 돼요.</p>
    <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-ink-2">
      <li><a href={TOKEN_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-bold text-primary underline-offset-2 hover:underline">GitHub 토큰 만들기<ExternalLink size={14} /></a> — ‘gist’ 권한만 체크된 상태로 열려요. 만료 기간을 고르고 생성하세요.</li>
      <li>생성된 토큰(ghp_로 시작)을 아래에 붙여 넣고 연결하세요.</li>
      <li>다른 기기에서도 같은 토큰을 넣으면 같은 기록을 써요.</li>
    </ol>
    <form className="mt-4 flex gap-2" onSubmit={(event) => { event.preventDefault(); void connect() }}>
      <input type="password" value={token} onChange={(event) => setToken(event.target.value)} placeholder="GitHub 토큰" aria-label="GitHub 토큰"
        autoComplete="off" autoCapitalize="off" spellCheck={false}
        className="min-h-12 min-w-0 flex-1 rounded-2xl border-2 border-line bg-bg-2 px-4 font-mono text-base outline-none focus:border-primary focus:bg-surface" />
      <button type="submit" disabled={busy || !token.trim()} className="btn btn-primary !min-h-12">{busy ? '연결 중…' : '연결'}</button>
    </form>
    {state.error && <p role="alert" className="mt-2 text-sm font-bold text-danger">{state.error}</p>}
    <p className="mt-3 text-[13px] leading-relaxed text-ink-3">토큰은 이 기기 브라우저에만 저장되고 앱 저장소나 백업 파일에는 들어가지 않아요. 토큰이 있으면 내 Gist를 읽고 쓸 수 있으니 다른 사람과 공유하지 마세요. 필요 없어지면 GitHub 설정에서 언제든 삭제할 수 있어요.</p>
  </div>
}
