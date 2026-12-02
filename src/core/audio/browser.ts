import { AudioEngine } from './engine.ts'
import type { StartTrack } from './engine.ts'

const start: StartTrack = (track, rate, ready, ended, error) => {
  if (track.url) {
    const audio = new Audio(track.url)
    audio.playbackRate = rate
    let attempt = 0
    const fail = () => error('음원 파일을 재생하지 못했습니다.')
    const resume = () => {
      const current = ++attempt
      void audio.play().then(
        () => { if (current === attempt) ready() },
        () => { if (current === attempt) fail() },
      )
    }
    audio.onended = ended
    audio.onerror = fail
    resume()
    return {
      pause: () => { attempt += 1; audio.pause() },
      resume,
      stop: () => {
        attempt += 1
        audio.onended = null
        audio.onerror = null
        audio.pause()
        audio.removeAttribute('src')
        audio.load()
      },
    }
  }

  const synth = window.speechSynthesis
  const lang = track.locale.split('-')[0]
  const voices = synth?.getVoices().filter((voice) => voice.lang.split(/[-_]/)[0] === lang) ?? []
  if (!voices.length) {
    error('이 언어의 음원을 사용할 수 없습니다. 기기의 음성 설정을 확인해 주세요.')
    return { pause() {}, resume() {}, stop() {} }
  }
  const speech = new SpeechSynthesisUtterance(track.speechText ?? track.text)
  speech.lang = track.locale
  const matchingVoices = voices.filter((voice) => voice.lang === track.locale)
  speech.voice = matchingVoices[track.speaker === '손님' && matchingVoices.length > 1 ? 1 : 0]
    ?? voices[0]
  speech.rate = rate
  speech.onstart = ready
  speech.onend = ended
  speech.onerror = () => error('기기 음성을 재생하지 못했습니다.')
  synth.speak(speech)
  return {
    pause: () => synth.pause(),
    resume: () => { synth.resume(); ready() },
    stop: () => {
      speech.onstart = null
      speech.onend = null
      speech.onerror = null
      synth.cancel()
      synth.resume()
    },
  }
}

export const audio = new AudioEngine(start)
