import type { LessonItem } from '../../types/content.ts'

/**
 * read-meaning:   see the original, choose the meaning
 * meaning-pick:   see the meaning, choose the original
 * listen-meaning: hear the original, choose the meaning
 * meaning-write:  see the meaning, type the original
 * dictation:      hear the original, type it
 */
export type QuizMode = 'read-meaning' | 'meaning-pick' | 'listen-meaning' | 'meaning-write' | 'dictation'
export const QUIZ_MODES: { mode: QuizMode; label: string; kind: string }[] = [
  { mode: 'listen-meaning', label: '듣고 뜻 고르기', kind: '객관식 · 오디오' },
  { mode: 'read-meaning', label: '보고 뜻 고르기', kind: '객관식 · 텍스트' },
  { mode: 'meaning-pick', label: '뜻 보고 원문 고르기', kind: '객관식 · 텍스트' },
  { mode: 'dictation', label: '듣고 받아쓰기', kind: '주관식 · 오디오' },
  { mode: 'meaning-write', label: '뜻 보고 원문 쓰기', kind: '주관식 · 텍스트' },
]
export const isWritten = (mode: QuizMode) => mode === 'meaning-write' || mode === 'dictation'
export const isAudio = (mode: QuizMode) => mode === 'listen-meaning' || mode === 'dictation'
/** Options show the original text (not the meaning). */
export const choosesOriginal = (mode: QuizMode) => mode === 'meaning-pick'

export type Question = { item: LessonItem; mode: QuizMode; options: string[]; answer: number }

function shuffle<T>(list: T[], random: () => number): T[] {
  const copy = [...list]
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1))
    ;[copy[index], copy[swap]] = [copy[swap], copy[index]]
  }
  return copy
}

/** Builds `count` questions cycling through the chosen modes; distractors prefer the same content type. */
export function buildQuiz(pool: LessonItem[], modes: QuizMode[], count = 10, choices = 4, random: () => number = Math.random): Question[] {
  const unique = [...new Map(pool.map((item) => [item.translation, item])).values()]
  if (unique.length < choices || !modes.length) return []
  return shuffle(unique, random).slice(0, count).map((item, index) => {
    const mode = modes[Math.floor(random() * modes.length)] ?? modes[index % modes.length]
    if (isWritten(mode)) return { item, mode, options: [], answer: -1 }
    const field = choosesOriginal(mode) ? 'text' : 'translation'
    const others = unique.filter((other) => other !== item && other[field] !== item[field])
    const sameType = others.filter((other) => other.type === item.type)
    const pool = [...shuffle(sameType, random), ...shuffle(others.filter((other) => other.type !== item.type), random)]
    const distractors = [...new Set(pool.map((other) => other[field]))].slice(0, choices - 1)
    const options = shuffle([item[field], ...distractors], random)
    return { item, mode, options, answer: options.indexOf(item[field]) }
  })
}

const stripPunctuation = (value: string) => value.normalize('NFC').toLocaleLowerCase().replace(/[\p{P}\p{S}\s]+/gu, '')
const stripAccents = (value: string) => value.normalize('NFD').replace(/\p{M}+/gu, '').normalize('NFC')
/** Only Latin and Cyrillic marks are optional accents; Thai vowels and tone marks are letters. */
const accentScript = (value: string) => /^[\p{Script=Latin}\p{Script=Cyrillic}\p{M}]*$/u.test(value.normalize('NFD'))

export type WrittenResult = 'correct' | 'accents' | 'wrong'

/**
 * Grades a typed answer: case, spaces and punctuation are ignored. For Latin/Cyrillic scripts a
 * missing accent counts as correct with a hint. For Chinese, pinyin (with or without tones) is accepted.
 */
export function gradeWritten(item: LessonItem, input: string): WrittenResult {
  const answer = stripPunctuation(item.text)
  const given = stripPunctuation(input)
  if (!given) return 'wrong'
  if (given === answer) return 'correct'
  if (accentScript(answer) && stripAccents(given) === stripAccents(answer)) return 'accents'
  const pinyin = item.details?.locale === 'zh-CN' ? item.details.pinyin : item.locale.startsWith('zh') ? item.pronunciation : undefined
  if (pinyin) {
    const target = stripPunctuation(pinyin)
    if (given === target || stripAccents(given).replace(/ü/g, 'u') === stripAccents(target).replace(/ü/g, 'u')) return 'correct'
  }
  return 'wrong'
}
