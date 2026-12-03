import { readLocal, writeLocal } from '../storage/local.ts'
import { QUIZ_KINDS, QUIZ_COUNTS } from './quiz.ts'
import type { PromptLanguage, QuizKind, QuizCount, ChineseAnswer } from './quiz.ts'

/** The last quiz setup, used as the default next time. */
export type QuizSetup = { prompt: PromptLanguage; kinds: QuizKind[]; count: QuizCount; chineseAnswer: ChineseAnswer }
const fallback: QuizSetup = { prompt: 'target', kinds: ['choice', 'choice-audio'], count: 10, chineseAnswer: 'hanzi' }

export function loadQuizSetup(): QuizSetup {
  const saved = (readLocal('quiz') ?? {}) as Partial<QuizSetup>
  const kinds = Array.isArray(saved.kinds) ? saved.kinds.filter((kind) => QUIZ_KINDS.some((entry) => entry.kind === kind)) : []
  return {
    prompt: saved.prompt === 'korean' || saved.prompt === 'random' || saved.prompt === 'target' ? saved.prompt : fallback.prompt,
    kinds: kinds.length ? kinds : fallback.kinds,
    count: QUIZ_COUNTS.includes(saved.count as QuizCount) ? saved.count as QuizCount : 10,
    chineseAnswer: saved.chineseAnswer === 'either' ? 'either' : 'hanzi',
  }
}
export const saveQuizSetup = (setup: QuizSetup) => writeLocal('quiz', setup)
