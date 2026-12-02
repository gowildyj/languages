/**
 * Single shared playback state machine.
 *
 * Every start/end/error callback and every gap timer captures the current `token`;
 * any cancel (stop, new item, skip, pause during a gap) bumps the token so stale
 * events from a previous utterance or timer are ignored.
 */
export type Track = { id: string; locale: string; text: string; speechText?: string; voice?: number; translation?: string }
export type Settings = { rate: number; repeats: number; gap: number; loop: boolean }
export type Playback = { pause(): void; resume(): void; stop(): void }
export type StartTrack = (
  track: Track, rate: number, ready: () => void, ended: () => void, error: (message: string) => void,
) => Playback

export type Phase = 'idle' | 'loading' | 'playing' | 'waiting' | 'paused' | 'error'
export type Snapshot = {
  phase: Phase
  mode?: 'single' | 'queue'
  /** Identifies which list a queue was started from, so a page can tell whether "play all" is its own. */
  queueId?: string
  track?: Track
  index: number
  total: number
  repetition: number
  /** Increments for every utterance started, so listeners can count plays without double-counting resumes. */
  utterance: number
  error?: string
}

const idle: Snapshot = { phase: 'idle', index: 0, total: 0, repetition: 0, utterance: 0 }
export const defaultSettings: Settings = { rate: 1, repeats: 1, gap: 1, loop: false }
export const isActive = (phase: Phase) => phase === 'playing' || phase === 'loading' || phase === 'waiting'

export class AudioEngine {
  private state = idle
  private tracks: Track[] = []
  private settings = defaultSettings
  private listeners = new Set<() => void>()
  private playback?: Playback
  private timer?: ReturnType<typeof setTimeout>
  private token = 0
  private deadline = 0
  private remaining = 0
  private next?: { index: number; repetition: number }

  private readonly start: StartTrack

  constructor(start: StartTrack) {
    this.start = start
  }

  snapshot = () => this.state
  queue = () => this.tracks
  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  private update(change: Partial<Snapshot>) {
    this.state = { ...this.state, ...change }
    for (const listener of this.listeners) listener()
  }

  private clearTimer() {
    clearTimeout(this.timer)
    this.timer = undefined
  }

  private cancel() {
    this.token += 1
    this.clearTimer()
    this.next = undefined
    this.playback?.stop()
    this.playback = undefined
  }

  stop = () => {
    this.cancel()
    this.tracks = []
    this.update({ ...idle, utterance: this.state.utterance, mode: undefined, queueId: undefined, track: undefined, error: undefined })
  }

  /** Individual playback: the current item toggles pause/resume; any other item cancels everything and plays once (× repeats). */
  playItem(track: Track, settings: Settings) {
    if (this.state.track?.id === track.id) {
      if (this.state.phase === 'paused') return this.resume()
      if (isActive(this.state.phase)) return this.pause()
    }
    this.begin([track], 'single', settings)
  }

  playQueue(tracks: Track[], settings: Settings, queueId = 'queue', startIndex = 0) {
    if (!tracks.length) return
    this.begin(tracks, 'queue', settings, queueId, Math.min(Math.max(0, startIndex), tracks.length - 1))
  }

  /** Applies new settings to the following utterances and gaps of the running session. */
  updateSettings(settings: Settings) {
    this.settings = { ...settings }
  }

  skip(delta: number) {
    if (this.state.mode !== 'queue' || !this.tracks.length) return
    const count = this.tracks.length
    let index = this.state.index + delta
    if (index < 0) index = this.settings.loop ? count - 1 : 0
    if (index >= count) {
      if (!this.settings.loop) return
      index = 0
    }
    this.play(index, 1)
  }

  private begin(tracks: Track[], mode: 'single' | 'queue', settings: Settings, queueId?: string, index = 0) {
    this.cancel()
    this.tracks = tracks
    this.settings = { ...settings }
    this.update({ phase: 'loading', mode, queueId, total: tracks.length, error: undefined })
    this.play(index, 1)
  }

  private play(index: number, repetition: number) {
    this.cancel()
    const token = this.token
    const track = this.tracks[index]
    this.update({ phase: 'loading', track, index, repetition, utterance: this.state.utterance + 1, error: undefined })
    const fail = (error: string) => {
      if (this.token !== token) return
      this.cancel()
      this.update({ phase: 'error', error })
    }
    try {
      const playback = this.start(track, this.settings.rate, () => {
        if (this.token === token && this.state.phase === 'loading') this.update({ phase: 'playing' })
      }, () => {
        if (this.token === token && this.state.phase !== 'paused') this.advance()
      }, fail)
      if (this.token !== token) {
        playback.stop()
        return
      }
      this.playback = playback
    } catch {
      fail('음성을 시작하지 못했습니다.')
    }
  }

  private advance() {
    const { index, repetition, mode } = this.state
    this.cancel()
    if (repetition < this.settings.repeats) {
      this.next = { index, repetition: repetition + 1 }
    } else if (mode === 'queue' && index + 1 < this.tracks.length) {
      this.next = { index: index + 1, repetition: 1 }
    } else if (mode === 'queue' && this.settings.loop) {
      this.next = { index: 0, repetition: 1 }
    } else {
      this.stop()
      return
    }
    this.remaining = this.settings.gap * 1000
    this.wait()
  }

  private wait() {
    const token = ++this.token
    const next = this.next
    if (!next) return
    this.update({ phase: 'waiting' })
    this.deadline = Date.now() + this.remaining
    this.timer = setTimeout(() => {
      if (this.token === token) this.play(next.index, next.repetition)
    }, this.remaining)
  }

  pause = () => {
    if (this.state.phase === 'waiting') {
      this.token += 1
      this.clearTimer()
      this.remaining = Math.max(0, this.deadline - Date.now())
    } else if (this.state.phase === 'playing' || this.state.phase === 'loading') {
      this.playback?.pause()
    } else return
    this.update({ phase: 'paused' })
  }

  resume = () => {
    if (this.state.phase !== 'paused') return
    if (this.next) this.wait()
    else {
      this.update({ phase: 'loading' })
      this.playback?.resume()
    }
  }

  toggle = () => {
    if (this.state.phase === 'paused') this.resume()
    else this.pause()
  }

  retry = () => {
    if (this.state.phase === 'error' && this.state.track) this.play(this.state.index, this.state.repetition)
  }
}
