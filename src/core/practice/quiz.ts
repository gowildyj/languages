import type { LessonItem } from '../../types/content.ts'

/**
 * Concrete question modes:
 * read-meaning        학습 언어 글 → 한국어 뜻 고르기          (학습 언어 · 객관식)
 * listen-meaning      학습 언어 소리 → 한국어 뜻 고르기        (학습 언어 · 객관식 듣기)
 * dictation           학습 언어 소리 → 학습 언어로 쓰기        (학습 언어 · 주관식 듣기)
 * meaning-pick        한국어 뜻 → 학습 언어 글 고르기          (한국어 · 객관식)
 * meaning-audio-pick  한국어 뜻 → 학습 언어 소리 보기 중 고르기 (한국어 · 객관식 듣기)
 * meaning-write       한국어 뜻 → 학습 언어로 쓰기            (한국어 · 주관식)
 */
export type QuizMode = 'read-meaning' | 'listen-meaning' | 'dictation' | 'meaning-pick' | 'meaning-audio-pick' | 'meaning-write'
export type PromptLanguage = 'target' | 'korean' | 'random'
export type QuizKind = 'choice' | 'choice-audio' | 'written' | 'written-audio'

export const QUIZ_KINDS: { kind: QuizKind; label: string }[] = [
  { kind: 'choice', label: '객관식' }, { kind: 'choice-audio', label: '객관식 · 듣기' },
  { kind: 'written', label: '주관식' }, { kind: 'written-audio', label: '주관식 · 듣기' },
]

const MATRIX: Record<'target' | 'korean', Partial<Record<QuizKind, QuizMode>>> = {
  target: { choice: 'read-meaning', 'choice-audio': 'listen-meaning', 'written-audio': 'dictation' },
  korean: { choice: 'meaning-pick', 'choice-audio': 'meaning-audio-pick', written: 'meaning-write' },
}

/** Human description of a mode, with the learning language's name filled in. */
export function modeLabel(mode: QuizMode, language: string) {
  return {
    'read-meaning': `${language} 읽고 뜻 고르기`,
    'listen-meaning': `${language} 듣고 뜻 고르기`,
    dictation: `${language} 듣고 받아쓰기`,
    'meaning-pick': `뜻 보고 ${language} 고르기`,
    'meaning-audio-pick': `뜻 보고 ${language} 소리 고르기`,
    'meaning-write': `뜻 보고 ${language}로 쓰기`,
  }[mode]
}

/** The modes produced by a prompt language and a set of kinds; impossible combinations are dropped. */
export function resolveModes(prompt: PromptLanguage, kinds: QuizKind[]): QuizMode[] {
  const sides = prompt === 'random' ? (['target', 'korean'] as const) : [prompt]
  return sides.flatMap((side) => kinds.map((kind) => MATRIX[side][kind])).filter((mode): mode is QuizMode => Boolean(mode))
}

export const isWritten = (mode: QuizMode) => mode === 'meaning-write' || mode === 'dictation'
/** The prompt is audio of the learning language. */
export const promptIsAudio = (mode: QuizMode) => mode === 'listen-meaning' || mode === 'dictation'
/** The options are the learning-language items (text or audio) rather than Korean meanings. */
export const choosesOriginal = (mode: QuizMode) => mode === 'meaning-pick' || mode === 'meaning-audio-pick'

export type Question = { item: LessonItem; mode: QuizMode; options: LessonItem[]; answer: number }

function shuffle<T>(list: T[], random: () => number): T[] {
  const copy = [...list]
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1))
    ;[copy[index], copy[swap]] = [copy[swap], copy[index]]
  }
  return copy
}

/** Builds `count` questions with randomly chosen modes; distractors prefer the same content type. */
export function buildQuiz(pool: LessonItem[], modes: QuizMode[], count = 10, choices = 4, random: () => number = Math.random): Question[] {
  const unique = [...new Map(pool.map((item) => [item.translation, item])).values()]
  if (unique.length < choices || !modes.length) return []
  return shuffle(unique, random).slice(0, count).map((item) => {
    const mode = modes[Math.floor(random() * modes.length)]
    if (isWritten(mode)) return { item, mode, options: [], answer: -1 }
    const others = unique.filter((other) => other !== item && other.text !== item.text)
    const ordered = [...shuffle(others.filter((other) => other.type === item.type), random), ...shuffle(others.filter((other) => other.type !== item.type), random)]
    const options = shuffle([item, ...ordered.slice(0, choices - 1)], random)
    return { item, mode, options, answer: options.indexOf(item) }
  })
}

/** Removes case, spacing, punctuation/symbols and accents (Latin/Cyrillic only — Thai marks are letters). */
export function normalizeAnswer(value: string) {
  const plain = value.normalize('NFC').toLocaleLowerCase().replace(/[\p{P}\p{S}\s]+/gu, '')
  return /^[\p{Script=Latin}\p{Script=Cyrillic}\p{M}\d]*$/u.test(plain.normalize('NFD'))
    ? plain.normalize('NFD').replace(/\p{M}+/gu, '').normalize('NFC')
    : plain
}

/**
 * True when a typed answer matches. Spaces, punctuation and accents never count
 * ("How are you?" = "howareyou", "garçon" = "garcon"). Chinese also accepts pinyin with or without tones.
 */
export function isCorrectWritten(item: LessonItem, input: string) {
  const given = normalizeAnswer(input)
  if (!given) return false
  if (given === normalizeAnswer(item.text)) return true
  const pinyin = item.details?.locale === 'zh-CN' ? item.details.pinyin : item.locale.startsWith('zh') ? item.pronunciation : undefined
  return Boolean(pinyin && given.replace(/ü/g, 'u') === normalizeAnswer(pinyin).replace(/ü/g, 'u'))
}
