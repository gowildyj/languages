import { useView } from '../../hooks/stores.ts'
import type { LessonItem } from '../../types/content.ts'
import { cx } from '../ui/cx.ts'

/**
 * A single small coloured dot after the original text — no words or symbols.
 * Blue = masculine / spoken by a man, pink = feminine / spoken by a woman, grey = neuter.
 * Deliberately not green/red, which mean known/unknown.
 */
export const GENDER_DOT = { masculine: 'bg-[#3b82f6]', feminine: 'bg-[#ec4899]', neuter: 'bg-[#9ca3af]' } as const
const LABEL = { masculine: '남성', feminine: '여성', neuter: '중성' } as const

/** Noun gender is shown on words only — on a sentence it would read as "this sentence is feminine". */
export const nounGender = (item: LessonItem) =>
  item.type === 'vocabulary' && item.details && 'gender' in item.details ? item.details.gender : undefined

export function GenderMarks({ item, className }: { item: LessonItem; className?: string }) {
  const { gender } = useView()
  const noun = nounGender(item)
  const speaker = item.speakerGender === 'male' ? 'masculine' : item.speakerGender === 'female' ? 'feminine' : undefined
  const kind = noun ?? speaker
  if (!gender || !kind) return null
  const label = noun ? `${LABEL[kind]} 명사` : `${LABEL[kind]}이 말할 때`
  return <span role="img" aria-label={label} title={label}
    className={cx('ml-2 inline-block size-2 shrink-0 translate-y-[-0.2em] rounded-full align-middle', GENDER_DOT[kind], className)} />
}
