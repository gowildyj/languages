import { useState } from 'react'
import type { ReactNode } from 'react'
import { coverGeneration } from '../../core/storage/view.ts'
import { useView } from '../../hooks/stores.ts'
import { cx } from '../ui/cx.ts'

/**
 * Wraps text that the learner can cover. When `covered` (global hide mode) the content keeps its
 * exact size but is painted as a flat grey block; tapping it reveals/re-covers just this one.
 * A per-item reveal only lasts until the global cover toggle changes again.
 * When not covered, taps fall through to the parent (which plays audio).
 */
export function Concealable({ covered, label, className, children }: { covered: boolean; label: string; className?: string; children: ReactNode }) {
  useView() // re-render on global toggles so the generation check below is fresh
  const generation = coverGeneration.get()
  const [reveal, setReveal] = useState<{ generation: number; revealed: boolean }>()
  if (!covered) return <div className={className}>{children}</div>
  const revealed = reveal?.generation === generation && reveal.revealed
  const hidden = !revealed
  const toggle = (event: React.SyntheticEvent) => { event.stopPropagation(); setReveal({ generation, revealed: !revealed }) }
  return <div role="button" tabIndex={0} aria-pressed={revealed} aria-label={hidden ? `${label} 보기` : `${label} 가리기`}
    onClick={toggle} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); toggle(event) } }}
    className={cx('cursor-pointer', hidden && 'concealed', className)}>
    <div aria-hidden={hidden}>{children}</div>
  </div>
}
