import { BookOpen, Headphones, Languages, LibraryBig, MessageCircle, MessagesSquare, ScrollText, Target } from 'lucide-react'
import type { Level, ModuleType, Unit } from '../../types/content.ts'

export const MODULE_TITLES: Record<ModuleType, string> = {
  alphabet: '문자', vocabulary: '단어', sentences: '문장', dialogues: '회화', grammar: '문법', readings: '읽기',
}
export const MODULE_ICONS: Record<ModuleType | 'listening' | 'practice', typeof BookOpen> = {
  alphabet: Languages, vocabulary: BookOpen, sentences: MessageCircle, dialogues: MessagesSquare, grammar: LibraryBig, readings: ScrollText,
  listening: Headphones, practice: Target,
}
export const LEVEL_LABELS: Record<Level, string> = { A1: '입문', A2: '초급', B1: '중급', B2: '중상급', C1: '고급', C2: '최상급' }
/** Modules whose units can be studied as flashcards and carry known/unknown marks. */
export const CARD_MODULES: ModuleType[] = ['vocabulary', 'sentences']

/** The heading a unit is listed under: its `group` (e.g. HSK 1급) or its CEFR level. */
/**
 * A unit's name where its group heading isn't shown (listening chips, cards, quiz, next unit):
 * HSK 1급 명사 rather than a bare 명사; derived example units read “… 예문”.
 */
export function unitLabel(unit: Pick<Unit, 'title' | 'group' | 'derived'>) {
  if (unit.derived?.kind === 'grammar') return `${unit.title} 예문`
  const group = unit.derived ? unit.group?.replace(/^단어 예문( · )?/, '') : unit.group
  const name = group && !unit.title.includes(group) ? `${group} ${unit.title}` : unit.title
  return unit.derived ? `${name} 예문` : name
}

export const unitGroup = (unit: Pick<Unit, 'group' | 'level'>) => unit.group ?? `${unit.level} ${LEVEL_LABELS[unit.level]}`
