import { Headphones, Pause, Play, RotateCcw, Square, Volume2 } from 'lucide-react'
import { useSyncExternalStore } from 'react'
import { audio } from '../../core/audio/browser.ts'
import type { Settings, Track } from '../../core/audio/engine.ts'

export function usePlayback() {
  return useSyncExternalStore(audio.subscribe, audio.snapshot)
}

export function AudioButton({ track, settings }: { track: Track; settings: Settings }) {
  const state = usePlayback()
  const active = state.track?.id === track.id && ['playing', 'loading', 'waiting'].includes(state.phase)
  return <button className={`icon-button speaker ${active ? 'active' : ''}`} type="button"
    aria-label={`${track.text} ${active ? '일시정지' : '듣기'}`} onClick={() => audio.playItem(track, settings)}>
    {active ? <Pause size={18} /> : <Volume2 size={19} />}
  </button>
}

export function SettingsPanel({ settings, onChange }: { settings: Settings; onChange: (settings: Settings) => void }) {
  return <details className="settings">
    <summary>재생 설정</summary>
    <div className="settings-fields">
      <label>배속<select value={settings.rate} onChange={(e) => onChange({ ...settings, rate: Number(e.target.value) })}>
        {[0.5, 0.75, 1, 1.25, 1.5, 2].map((rate) => <option key={rate} value={rate}>{rate}×</option>)}
      </select></label>
      <label>항목 반복<select value={settings.repeats} onChange={(e) => onChange({ ...settings, repeats: Number(e.target.value) })}>
        {[1, 3, 5, 10, 20, Infinity].map((count) => <option key={count} value={count}>{Number.isFinite(count) ? `${count}회` : '무한'}</option>)}
      </select></label>
      <label>재생 간격<select value={settings.gap} onChange={(e) => onChange({ ...settings, gap: Number(e.target.value) })}>
        {Array.from({ length: 11 }, (_, seconds) => <option key={seconds} value={seconds}>{seconds}초</option>)}
      </select></label>
      <label className="checkbox"><input type="checkbox" checked={settings.loop} onChange={(e) => onChange({ ...settings, loop: e.target.checked })} />목록 반복</label>
    </div>
    <p>설정은 다음 재생부터 적용됩니다. 기본 음원은 합성음이며, 음원 항목이 없으면 기기 음성을 임시로 사용합니다.</p>
  </details>
}

export function Player({ detailed = false }: { detailed?: boolean }) {
  const state = usePlayback()
  if (state.phase === 'error') return <div className="player error-player" role="alert">
    <span>{state.error}</span>
    <button className="icon-button" aria-label="재시도" onClick={audio.retry}><RotateCcw size={18} /></button>
    <button className="icon-button" aria-label="닫기" onClick={audio.stop}><Square size={16} /></button>
  </div>
  if (state.mode !== 'queue' || !state.track) return null
  return <aside className="player" aria-label="전체 듣기 플레이어">
    <Headphones size={21} />
    <div><strong lang={state.track.locale}>{state.track.text}</strong>
      {detailed && <small>{state.index + 1}/{state.total}번째 · {state.repetition}회차</small>}
    </div>
    <button className="icon-button" aria-label={state.phase === 'paused' ? '재개' : '일시정지'} onClick={state.phase === 'paused' ? audio.resume : audio.pause}>
      {state.phase === 'paused' ? <Play size={18} /> : <Pause size={18} />}
    </button>
    <button className="icon-button" aria-label="정지" onClick={audio.stop}><Square size={16} /></button>
  </aside>
}
