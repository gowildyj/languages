import { SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'
import { GAPS, RATES, REPEATS, settingsStore } from '../../core/storage/settings.ts'
import { viewStore } from '../../core/storage/view.ts'
import type { Settings } from '../../core/audio/engine.ts'
import { wakeLockSupported } from '../../core/audio/awake.ts'
import { prefsStore } from '../../core/storage/prefs.ts'
import { usePrefs, useSettings, useView } from '../../hooks/stores.ts'
import { Segmented } from '../ui/Segmented.tsx'
import { Sheet } from '../ui/Sheet.tsx'
import { Switch } from '../ui/Switch.tsx'

export const repeatLabel = (count: number) => Number.isFinite(count) ? `${count}회` : '무한'

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="space-y-2.5"><p className="text-[15px] font-bold">{label}</p>{children}</div>
}

export function PlaybackSettings({ display = true }: { display?: boolean }) {
  const settings = useSettings()
  const view = useView()
  const prefs = usePrefs()
  const change = (next: Partial<Settings>) => settingsStore.set({ ...settings, ...next })
  return <div className="space-y-6">
    <Field label="재생 속도">
      <Segmented label="재생 속도" value={settings.rate} onChange={(rate) => change({ rate })}
        options={RATES.map((rate) => ({ value: rate, label: `${rate}×` }))} />
    </Field>
    <Field label="항목마다 반복">
      <Segmented label="항목마다 반복" value={settings.repeats} onChange={(repeats) => change({ repeats })}
        options={REPEATS.map((count) => ({ value: count, label: Number.isFinite(count) ? String(count) : '∞' }))} />
    </Field>
    <Field label="반복 사이 간격 (초)">
      <Segmented label="반복 사이 간격(초)" value={settings.gap} onChange={(gap) => change({ gap })}
        options={GAPS.map((gap) => ({ value: gap, label: String(gap) }))} />
    </Field>
    <Field label="전체 듣기에서 뜻 읽기 (한국어)">
      <Segmented label="뜻 읽기" value={settings.meaning} onChange={(meaning) => change({ meaning })}
        options={[{ value: 'off', label: '끄기' }, { value: 'before', label: '원문 앞' }, { value: 'after', label: '원문 뒤' }]} />
    </Field>
    <div className="divide-y-2 divide-line">
      <div className="pb-2"><Switch label="목록 반복" description="전체 듣기가 끝나면 처음부터 다시 재생" checked={settings.loop} onChange={(loop) => change({ loop })} /></div>
      <div className="py-2"><Switch label="예문 읽기" description="전체 듣기·카드 자동 넘김에서 단어 다음에 예문도 읽기" checked={settings.examples} onChange={(examples) => change({ examples })} /></div>
      <div className="py-2"><Switch label="순서 랜덤" description="전체 듣기를 무작위 순서로 재생" checked={settings.shuffle} onChange={(shuffle) => change({ shuffle })} /></div>
      {wakeLockSupported && <div className="py-2"><Switch label="전체 듣기 중 화면 켜두기" description="화면이 저절로 꺼지면 기기 음성도 멈춰요. 전원 버튼으로 끄면 멈추는 건 막을 수 없어요." checked={prefs.keepAwake} onChange={(keepAwake) => prefsStore.set({ keepAwake })} /></div>}
      {display && <div className="py-2"><Switch label="발음 보기" description="원문 아래에 로마자·병음·발음 기호 표시" checked={view.pronunciation} onChange={(value) => viewStore.set('pronunciation', value)} /></div>}
      {display && <div className="pt-2"><Switch label="성별 점 표시" description="원문 뒤 작은 점 · 파랑 남성, 분홍 여성, 회색 중성 (단어는 명사의 성, 문장은 말하는 사람)" checked={view.gender} onChange={(value) => viewStore.set('gender', value)} /></div>}
    </div>
  </div>
}

export function SettingsButton({ compact = false }: { compact?: boolean }) {
  const settings = useSettings()
  const [open, setOpen] = useState(false)
  const custom = settings.rate !== 1 || settings.repeats !== 1 || settings.loop || settings.shuffle || settings.meaning !== 'off' || settings.examples
  return <>
    <button type="button" onClick={() => setOpen(true)} aria-label={`재생 설정: ${settings.rate}배속, ${repeatLabel(settings.repeats)} 반복`}
      className={compact ? 'relative grid size-10 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-bg-2 hover:text-ink'
        : 'relative inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-bold text-ink-2 tabular-nums hover:bg-bg-2 hover:text-ink'}>
      <SlidersHorizontal size={19} strokeWidth={2.2} />
      {!compact && <span>{settings.rate}×</span>}
      {custom && <span aria-hidden className="absolute top-2 right-1.5 size-2 rounded-full bg-primary" />}
    </button>
    <Sheet open={open} onClose={() => setOpen(false)} title="재생 설정"><PlaybackSettings /></Sheet>
  </>
}
