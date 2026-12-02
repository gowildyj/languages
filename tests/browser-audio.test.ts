import assert from 'node:assert/strict'
import { test } from 'node:test'
import { audio } from '../src/core/audio/browser.ts'
import { defaultSettings } from '../src/core/audio/engine.ts'

const track = { id: 'fr-u', locale: 'fr-FR', text: 'u', speechText: 'tu' }

class Utterance {
  lang = ''
  rate = 1
  voice?: { lang: string; default: boolean }
  onstart?: (() => void) | null
  onresume?: (() => void) | null
  onend?: (() => void) | null
  onerror?: ((event: { error: string }) => void) | null
  readonly text: string

  constructor(text: string) { this.text = text }
}

function browser(voices: { lang: string; default: boolean }[]) {
  const spoken: Utterance[] = []
  const synth = {
    paused: false,
    getVoices: () => voices,
    speak: (speech: Utterance) => spoken.push(speech),
    pause() { this.paused = true },
    resume() { this.paused = false },
    cancel() {},
  }
  Object.defineProperty(globalThis, 'window', {
    configurable: true, value: { SpeechSynthesisUtterance: Utterance, speechSynthesis: synth },
  })
  return { synth, spoken }
}

test('uses browser speech with the lesson locale, pronunciation text and rate', (t) => {
  const voice = { lang: 'fr_FR', default: true }
  const { spoken, synth } = browser([{ lang: 'en-US', default: true }, voice])
  t.after(audio.stop)
  audio.playItem(track, { ...defaultSettings, rate: 0.75 })
  const speech = spoken[0]
  assert.equal(speech.text, 'tu')
  assert.equal(speech.lang, 'fr-FR')
  assert.equal(speech.voice, voice)
  assert.equal(speech.rate, 0.75)
  assert.equal(audio.snapshot().phase, 'loading')
  speech.onstart?.()
  assert.equal(audio.snapshot().phase, 'playing')
  audio.playItem(track, defaultSettings)
  assert.equal(synth.paused, true)
  audio.playItem(track, defaultSettings)
  assert.equal(synth.paused, false)
  speech.onresume?.()
  assert.equal(audio.snapshot().phase, 'playing')
  speech.onend?.()
  assert.equal(audio.snapshot().phase, 'idle')
})

test('lets the browser pick by locale when its voice list has not loaded', (t) => {
  const { spoken } = browser([])
  t.after(audio.stop)
  audio.playItem(track, defaultSettings)
  assert.equal(spoken[0].lang, 'fr-FR')
  assert.equal(spoken[0].voice, undefined)
  spoken[0].onerror?.({ error: 'language-unavailable' })
  assert.equal(audio.snapshot().phase, 'error')
  audio.retry()
  assert.equal(spoken.length, 2)
})

test('reports an unavailable language if only unrelated voices are installed', (t) => {
  const { spoken } = browser([{ lang: 'en-US', default: true }])
  t.after(audio.stop)
  audio.playItem(track, defaultSettings)
  assert.equal(spoken.length, 0)
  assert.equal(audio.snapshot().phase, 'error')
})
