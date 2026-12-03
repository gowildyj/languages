import { Mars, Venus } from 'lucide-react'
import { useView } from '../../hooks/stores.ts'
import type { LessonItem } from '../../types/content.ts'
import { cx } from '../ui/cx.ts'

/**
 * Gender colours are deliberately not green/red (those mean known/unknown) and only ever tint a
 * small mark, never the whole text: blue = masculine, orchid = feminine, grey = neuter.
 */
const TONE = {
  masculine: 'bg-[#1c7ed6]/12 text-[#1c7ed6] dark:text-[#74b9ff]',
  feminine: 'bg-[#be4bdb]/12 text-[#be4bdb] dark:text-[#e599f7]',
  neuter: 'bg-ink-3/15 text-ink-2',
} as const
const NOUN = { masculine: '남성', feminine: '여성', neuter: '중성' } as const

/** Noun gender is shown on words only — on a sentence it would read as "this sentence is feminine". */
export const nounGender = (item: LessonItem) =>
  item.type === 'vocabulary' && item.details && 'gender' in item.details ? item.details.gender : undefined

/**
 * Inline marks after the original text:
 * - noun gender (French, Russian, …) as a tiny word chip "남성 / 여성 / 중성"
 * - speaker gender (Thai ครับ/ค่ะ, French Enchanté/Enchantée) as a ♂/♀ symbol
 */
export function GenderMarks({ item, className }: { item: LessonItem; className?: string }) {
  const { gender } = useView()
  const noun = nounGender(item)
  if (!gender || (!noun && !item.speakerGender)) return null
  return <span className={cx('ml-1.5 inline-flex translate-y-[-0.15em] items-center gap-1 align-middle', className)}>
    {noun && <span title={`${NOUN[noun]} 명사`} aria-label={`${NOUN[noun]} 명사`}
      className={cx('rounded-md px-1.5 py-px font-sans text-[11px] leading-[1.5] font-bold', TONE[noun])}>{NOUN[noun]}</span>}
    {item.speakerGender && <span title={item.speakerGender === 'male' ? '남성이 말할 때' : '여성이 말할 때'} aria-label={item.speakerGender === 'male' ? '남성 화자' : '여성 화자'}
      className={cx('grid size-[1.35rem] place-items-center rounded-full', item.speakerGender === 'male' ? TONE.masculine : TONE.feminine)}>
      {item.speakerGender === 'male' ? <Mars size={13} strokeWidth={2.6} /> : <Venus size={13} strokeWidth={2.6} />}
    </span>}
  </span>
}
