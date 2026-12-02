import { AudioEngine } from './engine.ts'
import type { StartTrack } from './engine.ts'

const unavailable = '이 언어의 브라우저 음성을 사용할 수 없습니다. 기기의 음성 설정을 확인해 주세요.'
const noPlayback = { pause() {}, resume() {}, stop() {} }

const start: StartTrack = (track, rate, ready, ended, error) => {
  const synth = window.speechSynthesis
  if (!synth || !window.SpeechSynthesisUtterance) {
    error('이 브라우저는 텍스트 음성 변환을 지원하지 않습니다.')
    return noPlayback
  }

  const normalize = (locale: string) => locale.replaceAll('_', '-').toLowerCase()
  const locale = normalize(track.locale)
  const language = locale.split('-')[0]
  const voices = synth.getVoices()
  const matching = voices.filter((voice) => normalize(voice.lang).split('-')[0] === language)
  if (voices.length && !matching.length) {
    error(unavailable)
    return noPlayback
  }

  const speech = new window.SpeechSynthesisUtterance(track.speechText ?? track.text)
  speech.lang = track.locale
  const exact = matching.filter((voice) => normalize(voice.lang) === locale)
  const candidates = exact.length ? exact : matching
  const primary = candidates.find((voice) => voice.default) ?? candidates[0]
  const secondary = candidates.find((voice) => voice !== primary)
  const voice = track.voice === 1 ? secondary ?? primary : primary
  // Some browsers populate getVoices() asynchronously and can select by lang themselves.
  if (voice) speech.voice = voice
  speech.rate = rate
  speech.onstart = ready
  speech.onresume = ready
  speech.onend = ended
  speech.onerror = ({ error: reason }) => error(
    reason === 'language-unavailable' || reason === 'voice-unavailable' || reason === 'synthesis-unavailable'
      ? unavailable : '브라우저 음성을 재생하지 못했습니다.',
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
