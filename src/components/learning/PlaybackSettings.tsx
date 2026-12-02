import { SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'
import { RATES, REPEATS, settingsStore } from '../../core/storage/settings.ts'
import type { Settings } from '../../core/audio/engine.ts'
import { useSettings } from '../../hooks/stores.ts'
import { Segmented } from '../ui/Segmented.tsx'
import { Sheet } from '../ui/Sheet.tsx'
import { Switch } from '../ui/Switch.tsx'

export const repeatLabel = (count: number) => Number.isFinite(count) ? `${count}회` : '무한'

function Field({ label, value, children }: { label: string; value?: string; children: React.ReactNode }) {
  return <div className="space-y-2.5">
    <div className="flex items-baseline justify-between"><span className="text-[15px] font-bold">{label}</span>{value && <span className="text-sm font-semibold text-primary tabular-nums">{value}</span>}</div>
    {children}
  </div>
}

export function PlaybackSettings() {
  const settings = useSettings()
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
    <Field label="반복 사이 간격" value={`${settings.gap}초`}>
      <input type="range" min={0} max={10} step={1} value={settings.gap} aria-label="반복 사이 간격(초)"
        onChange={(event) => change({ gap: Number(event.target.value) })} className="h-11 w-full" />
    </Field>
    <Switch label="목록 반복" description="전체 듣기가 끝나면 처음부터 다시 재생" checked={settings.loop} onChange={(loop) => change({ loop })} />
  </div>
}

export function SettingsButton() {
  const settings = useSettings()
  const [open, setOpen] = useState(false)
  const custom = settings.rate !== 1 || settings.repeats !== 1 || settings.loop
  return <>
    <button type="button" onClick={() => setOpen(true)} aria-label={`재생 설정: ${settings.rate}배속, ${repeatLabel(settings.repeats)} 반복`}
      className="relative inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-bold text-ink-2 tabular-nums hover:bg-bg-2 hover:text-ink">
      <SlidersHorizontal size={19} strokeWidth={2.2} />
      <span>{settings.rate}×</span>
      {custom && <span aria-hidden className="absolute top-2 right-1.5 size-2 rounded-full bg-primary" />}
    </button>
    <Sheet open={open} onClose={() => setOpen(false)} title="재생 설정"><PlaybackSettings /></Sheet>
  </>
}
