import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chooseVoice, rankVoices } from '../src/core/audio/voices.ts'

const v = (name: string, lang: string) => ({ name, lang, voiceURI: name })

test('Mandarin is preferred over Cantonese and Taiwan voices for zh-CN', () => {
  const voices = [v('Sin-ji', 'zh-HK'), v('Mei-Jia', 'zh-TW'), v('English', 'en-US'), v('Tingting', 'zh-CN')]
  assert.deepEqual(rankVoices(voices, 'zh-CN').map(({ name }) => name), ['Tingting', 'Mei-Jia', 'Sin-ji'])
})

test('cmn-Hans-CN counts as an exact Mandarin match', () => {
  assert.equal(chooseVoice([v('HK', 'yue-HK'), v('Android', 'cmn-Hans-CN')], 'zh-CN')?.name, 'Android')
})

test('a saved voice wins while it is installed; otherwise the best ranked voice', () => {
  const voices = [v('A', 'fr-FR'), v('B', 'fr-FR'), v('C', 'fr-CA')]
  assert.equal(chooseVoice(voices, 'fr-FR', 'B')?.name, 'B')
  assert.equal(chooseVoice(voices, 'fr-FR', 'gone')?.name, 'A')
})

test('the second speaker gets a different voice of the same locale when available', () => {
  const voices = [v('A', 'th-TH'), v('B', 'th-TH')]
  assert.equal(chooseVoice(voices, 'th-TH', undefined, true)?.name, 'B')
  assert.equal(chooseVoice([v('A', 'th-TH')], 'th-TH', undefined, true)?.name, 'A')
})

test('no voice for an unrelated language', () => {
  assert.deepEqual(rankVoices([v('E', 'en-US')], 'ru-RU'), [])
})
