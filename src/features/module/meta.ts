import { BookOpen, Headphones, Languages, LibraryBig, MessageCircle, MessagesSquare, ScrollText, Target } from 'lucide-react'
import type { Level, ModuleType } from '../../types/content.ts'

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
