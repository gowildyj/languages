import type { LessonItem } from '../../types/content.ts'

export type Question = { item: LessonItem; options: string[]; answer: number }

function shuffle<T>(list: T[], random: () => number): T[] {
  const copy = [...list]
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1))
    ;[copy[index], copy[swap]] = [copy[swap], copy[index]]
  }
  return copy
}

/**
 * Builds a listening quiz: hear the item, choose its meaning among `choices` distinct translations.
 * Distractors come from the same content type first so options are comparable.
 */
export function buildQuiz(pool: LessonItem[], count = 10, choices = 4, random: () => number = Math.random): Question[] {
  const unique = [...new Map(pool.map((item) => [item.translation, item])).values()]
  if (unique.length < choices) return []
  return shuffle(unique, random).slice(0, count).map((item) => {
    const sameType = unique.filter((other) => other !== item && other.type === item.type)
    const others = unique.filter((other) => other !== item && other.type !== item.type)
    const distractors = [...shuffle(sameType, random), ...shuffle(others, random)].slice(0, choices - 1).map((other) => other.translation)
    const options = shuffle([item.translation, ...distractors], random)
    return { item, options, answer: options.indexOf(item.translation) }
  })
}
