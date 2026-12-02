import { BookOpen, Languages, LibraryBig, MessageCircle, MessagesSquare, ScrollText } from 'lucide-react'
import type { ModuleType } from '../../types/content.ts'

export const MODULE_TITLES: Record<ModuleType, string> = {
  alphabet: '문자·발음', vocabulary: '단어', sentences: '문장', dialogues: '회화', grammar: '문법', readings: '읽기',
}
export const MODULE_ICONS: Record<ModuleType, typeof BookOpen> = {
  alphabet: Languages, vocabulary: BookOpen, sentences: MessageCircle, dialogues: MessagesSquare, grammar: LibraryBig, readings: ScrollText,
}
