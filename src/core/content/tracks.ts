import type { Track } from '../audio/engine.ts'
import type { Example, LessonItem } from '../../types/content.ts'

export const toTrack = (item: LessonItem, voice?: number): Track => ({
  id: item.id, locale: item.locale, text: item.text, speechText: item.speechText, translation: item.translation, voice,
  ...(item.speakerGender ? { gender: item.speakerGender } : {}),
  ...(item.examples?.length ? { examples: item.examples.map(({ text, translation }) => ({ text, translation })) } : {}),
})

export const exampleTrack = (item: LessonItem, example: Example, index: number): Track => ({
  id: `${item.id}~ex${index}`, locale: item.locale, text: example.text, translation: example.translation,
})

/** Dialogue turns get a voice per speaker, in order of first appearance. */
export function toTracks(items: LessonItem[]): Track[] {
  const speakers: string[] = []
  return items.map((item) => {
    if (!item.speaker) return toTrack(item)
    if (!speakers.includes(item.speaker)) speakers.push(item.speaker)
    return toTrack(item, speakers.indexOf(item.speaker) % 2)
  })
}
