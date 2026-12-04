import assert from 'node:assert/strict'
import { test } from 'node:test'
import { SYSTEM_VOICE, chooseVoice, pickVoice, rankVoices, voiceGender } from '../src/core/audio/voices.ts'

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

test('voice gender is inferred from common voice names, unknown names stay unknown', () => {
  assert.equal(voiceGender('Thomas'), 'male')
  assert.equal(voiceGender('Amélie'), 'female')
  assert.equal(voiceGender('Microsoft Henri Online (Natural) - French (France)'), 'male')
  assert.equal(voiceGender('Microsoft Denise Online (Natural) - French (France)'), 'female')
  assert.equal(voiceGender('Microsoft Yunxi Online (Natural) - Chinese (Mainland)'), 'male')
  assert.equal(voiceGender('Kanya'), 'female')
  assert.equal(voiceGender('Google français'), undefined)
  assert.equal(voiceGender('fr-fr-x-frc-local'), undefined)
  assert.equal(voiceGender('Some Female Voice'), 'female')
})

test('lines spoken by a man or a woman get a matching voice; otherwise the default voice, unchanged', () => {
  const both = [v('Amélie', 'fr-FR'), v('Thomas', 'fr-FR')]
  assert.equal(pickVoice(both, 'fr-FR', { gender: 'male' })?.name, 'Thomas')
  assert.equal(pickVoice(both, 'fr-FR', { gender: 'female' })?.name, 'Amélie')
  assert.equal(pickVoice([v('Amélie', 'fr-FR')], 'fr-FR', { gender: 'male' })?.name, 'Amélie')
})

test('the same voice listed twice (compact + enhanced) counts once, keeping the better copy', () => {
  const voices = [
    { name: 'Milena', lang: 'ru-RU', voiceURI: 'com.apple.voice.compact.ru-RU.Milena' },
    { name: 'Milena', lang: 'ru-RU', voiceURI: 'com.apple.voice.enhanced.ru-RU.Milena' },
    { name: 'Milena', lang: 'ru_RU', voiceURI: 'Milena' },
  ]
  const ranked = rankVoices(voices, 'ru-RU')
  assert.equal(ranked.length, 1)
  assert.match(ranked[0].voiceURI, /enhanced/)
})

test("the learner's own choice for a gender wins", () => {
  const voices = [v('Google français', 'fr-FR'), v('Thomas', 'fr-FR')]
  assert.equal(pickVoice(voices, 'fr-FR', { gender: 'male', genderPreferred: { male: 'Google français' } })?.name, 'Google français')
})

test('"device default" leaves the voice to the OS unless a gendered voice was chosen explicitly', () => {
  const voices = [v('Amélie', 'fr-FR'), v('Thomas', 'fr-FR')]
  assert.equal(chooseVoice(voices, 'fr-FR', SYSTEM_VOICE), undefined)
  assert.equal(pickVoice(voices, 'fr-FR', { preferred: SYSTEM_VOICE, gender: 'male' }), undefined)
  assert.equal(pickVoice(voices, 'fr-FR', { preferred: SYSTEM_VOICE, gender: 'male', genderPreferred: { male: 'Thomas' } })?.name, 'Thomas')
})
