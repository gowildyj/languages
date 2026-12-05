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

export const QUIZ_COUNTS = [10, 20, 30, 50, 100, 'all'] as const
export type QuizCount = typeof QUIZ_COUNTS[number]
export type ChineseAnswer = 'hanzi' | 'either'
export type QuizHistory = Readonly<Record<string, number>>

/** Unanswered items first, then least recently answered; ties are random.
 * A retry restricts question items, not the distractor pool.
 */
export function buildQuiz(pool: LessonItem[], modes: QuizMode[], count: number | 'all' = 10, choices = 4, random: () => number = Math.random, history: QuizHistory = {}, retry?: ReadonlySet<string>): Question[] {
  const unique = [...new Map(pool.map(item => [item.id, item])).values()]
  if (!modes.length) return []
  const eligible = shuffle(unique.filter(item => !retry || retry.has(item.id)), random)
    .sort((a, b) => (history[a.id] ?? 0) - (history[b.id] ?? 0))
  const result: Question[] = []
  const limit = count === 'all' ? eligible.length : count
  const labels = new Map(unique.map(item => [item.id, { text: normalizeAnswer(item.text), meaning: normalizeAnswer(item.translation) }]))
  const randomized = shuffle(unique, random)
  const byType = new Map<LessonItem['type'], LessonItem[]>()
  for (const item of randomized) {
    const group = byType.get(item.type) ?? []
    group.push(item)
    byType.set(item.type, group)
  }
  const hasChoice = modes.some(mode => !isWritten(mode))
  for (const item of eligible) {
    if (result.length >= limit) break
    const selected = [item]
    if (hasChoice) {
      // Random cyclic scans of shuffled pools avoid re-shuffling thousands of items per question.
      const label = labels.get(item.id)!
      const texts = new Set([label.text]), meanings = new Set([label.meaning])
      const addOptions = (candidates: LessonItem[]) => {
        const offset = Math.floor(random() * candidates.length)
        for (let i = 0; i < candidates.length && selected.length < choices; i++) {
          const other = candidates[(offset + i) % candidates.length]
          const { text, meaning } = labels.get(other.id)!
          if (texts.has(text) || meanings.has(meaning)) continue
          texts.add(text); meanings.add(meaning); selected.push(other)
        }
      }
      addOptions(byType.get(item.type) ?? [])
      if (selected.length < choices) addOptions(randomized)
    }
    const validModes = modes.filter(mode => isWritten(mode) || selected.length > 1)
    if (!validModes.length) continue
    const mode = validModes[Math.floor(random() * validModes.length)]
    if (isWritten(mode)) { result.push({ item, mode, options: [], answer: -1 }); continue }
    const options = shuffle(selected, random)
    result.push({ item, mode, options, answer: options.indexOf(item) })
  }
  return result
}

/** Removes case, spacing, punctuation/symbols and accents (Latin/Cyrillic only — Thai marks are letters). */
export function normalizeAnswer(value: string) {
  const plain = value.normalize('NFC').toLocaleLowerCase().replace(/[\p{P}\p{S}\s]+/gu, '')
    // Arabic: vowel marks and tatweel are optional in writing, and hamza seats on alif vary.
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا')
  return /^[\p{Script=Latin}\p{Script=Cyrillic}\p{M}\d]*$/u.test(plain.normalize('NFD'))
    ? plain.normalize('NFD').replace(/\p{M}+/gu, '').normalize('NFC')
    : plain
}

/** Ignore tone marks for keyboard convenience, but distinguish u from ü (v/u:). */
function normalizePinyin(value: string) {
  return value.toLowerCase().replace(/u:/g, 'v').normalize('NFD')
    .replace(/u\u0308/g, 'v').replace(/\p{M}/gu, '')
    .replace(/([a-z])[0-5](?=\s|[a-z'’]|$)/g, '$1')
    .replace(/[\s'’.-]/g, '')
}

export function isCorrectWritten(item: LessonItem, input: string, chineseAnswer: ChineseAnswer = 'either') {
  const given = normalizeAnswer(input)
  if (!given) return false
  if (given === normalizeAnswer(item.text)) return true
  if (chineseAnswer === 'hanzi' || !item.locale.startsWith('zh')) return false
  const pinyin = item.details?.locale === 'zh-CN' ? item.details.pinyin : item.pronunciation
  const roman = normalizePinyin(input)
  return Boolean(pinyin && /^[a-z]+$/.test(roman) && pinyin.split('/').some(value => normalizePinyin(value) === roman))
}

/** Never grade an unfinished IME composition, even when its temporary text matches. */
export function shouldAutoGradeWritten(item: LessonItem, input: string, chineseAnswer: ChineseAnswer, composing: boolean) {
  return !composing && isCorrectWritten(item, input, chineseAnswer)
}
