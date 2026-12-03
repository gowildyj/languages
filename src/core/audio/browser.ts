import { AudioEngine } from './engine.ts'
import type { StartTrack } from './engine.ts'
import { pickVoice, rankVoices } from './voices.ts'
import { prefsStore } from '../storage/prefs.ts'

const unavailable = '이 언어의 기기 음성이 없습니다. 설정 > 기기 음성에서 확인해 주세요.'
const noPlayback = { pause() {}, resume() {}, stop() {} }

const start: StartTrack = (track, rate, ready, ended, error) => {
  const synth = window.speechSynthesis
  if (!synth || !window.SpeechSynthesisUtterance) {
    error('이 브라우저는 음성 재생을 지원하지 않습니다.')
    return noPlayback
  }
  const voices = synth.getVoices()
  if (voices.length && !rankVoices(voices, track.locale).length) {
    error(unavailable)
    return noPlayback
  }

  // Always speak the learning-language text (or its speechText), never the Korean translation.
  const speech = new window.SpeechSynthesisUtterance(track.speechText ?? track.text)
  speech.lang = track.locale
  const prefs = prefsStore.get()
  const { voice, pitch } = pickVoice(voices, track.locale, {
    preferred: prefs.voices[track.locale], alternate: track.voice === 1, gender: track.gender, genderPreferred: prefs.genderVoices[track.locale],
  })
  // Some browsers populate getVoices() asynchronously and can still select by lang.
  if (voice) speech.voice = voice
  speech.pitch = pitch
  speech.rate = rate
  speech.onstart = ready
  speech.onresume = ready
  speech.onend = ended
  speech.onerror = ({ error: reason }) => error(
    reason === 'language-unavailable' || reason === 'voice-unavailable' || reason === 'synthesis-unavailable'
      ? unavailable : '음성을 재생하지 못했습니다.',
  )
  synth.speak(speech)
  return {
    pause: () => synth.pause(),
    resume: () => synth.resume(),
    stop: () => {
      speech.onstart = null
      speech.onresume = null
      speech.onend = null
      speech.onerror = null
      synth.cancel()
      if (synth.paused) synth.resume()
    },
  }
}

export const audio = new AudioEngine(start)

/** Progressive Media Session support: metadata and lock-screen actions where the browser offers them. */
if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
  const session = navigator.mediaSession
  const handlers: [MediaSessionAction, () => void][] = [
    ['play', audio.resume], ['pause', audio.pause], ['stop', audio.stop],
    ['previoustrack', () => audio.skip(-1)], ['nexttrack', () => audio.skip(1)],
  ]
  for (const [action, handler] of handlers) {
    try { session.setActionHandler(action, handler) } catch { /* Unsupported action. */ }
  }
  let last: string | undefined
  audio.subscribe(() => {
    const { track, phase, mode } = audio.snapshot()
    session.playbackState = phase === 'paused' ? 'paused' : phase === 'idle' ? 'none' : 'playing'
    const key = mode === 'queue' && track ? track.id : undefined
    if (key === last) return
    last = key
    try { session.metadata = key && track && typeof MediaMetadata !== 'undefined' ? new MediaMetadata({ title: track.text, artist: track.translation ?? 'Languages' }) : null }
    catch { /* Metadata unsupported. */ }
  })
}
