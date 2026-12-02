import { readLocal, writeLocal } from '../storage/local.ts'
import { QUIZ_KINDS } from './quiz.ts'
import type { PromptLanguage, QuizKind } from './quiz.ts'

/** The last quiz setup, used as the default next time. */
export type QuizSetup = { prompt: PromptLanguage; kinds: QuizKind[]; count: number }
const fallback: QuizSetup = { prompt: 'target', kinds: ['choice', 'choice-audio'], count: 10 }

export function loadQuizSetup(): QuizSetup {
  const saved = (readLocal('quiz') ?? {}) as Partial<QuizSetup>
  const kinds = Array.isArray(saved.kinds) ? saved.kinds.filter((kind) => QUIZ_KINDS.some((entry) => entry.kind === kind)) : []
  return {
    prompt: saved.prompt === 'korean' || saved.prompt === 'random' || saved.prompt === 'target' ? saved.prompt : fallback.prompt,
    kinds: kinds.length ? kinds : fallback.kinds,
    count: saved.count === 20 ? 20 : saved.count === 30 ? 30 : 10,
  }
}
export const saveQuizSetup = (setup: QuizSetup) => writeLocal('quiz', setup)
