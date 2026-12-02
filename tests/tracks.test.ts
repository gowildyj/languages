import assert from 'node:assert/strict'
import { test } from 'node:test'
import { toTracks } from '../src/core/content/tracks.ts'
import type { LessonItem } from '../src/types/content.ts'

const turn = (id: string, speaker: string): LessonItem => ({ id, locale: 'fr-FR', type: 'dialogues', text: id, translation: id, level: 'A1', speaker })

test('dialogue speakers alternate voices in order of appearance', () => {
  const tracks = toTracks([turn('a', '직원'), turn('b', '손님'), turn('c', '직원')])
  assert.deepEqual(tracks.map(({ voice }) => voice), [0, 1, 0])
})

test('speechText is passed through for letters', () => {
  const [track] = toTracks([{ id: 'x', locale: 'th-TH', type: 'alphabet', text: 'ก', translation: '닭', level: 'A1', speechText: 'กอ ไก่' }])
  assert.equal(track.speechText, 'กอ ไก่')
})
