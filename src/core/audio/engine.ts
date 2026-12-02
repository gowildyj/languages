export type Track = { id: string; locale: string; text: string; speechText?: string; url?: string; speaker?: string }
export type Settings = { rate: number; repeats: number; gap: number; loop: boolean }
export type Playback = { pause(): void; resume(): void; stop(): void }
export type StartTrack = (
  track: Track, rate: number, ready: () => void, ended: () => void, error: (message: string) => void,
) => Playback

type Phase = 'idle' | 'loading' | 'playing' | 'waiting' | 'paused' | 'error'
type Snapshot = {
  phase: Phase
  mode?: 'single' | 'queue'
  track?: Track
  index: number
  total: number
  repetition: number
  error?: string
}

const idle: Snapshot = { phase: 'idle', index: 0, total: 0, repetition: 0 }
export const defaultSettings: Settings = { rate: 1, repeats: 1, gap: 1, loop: false }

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
    this.update({ ...idle, mode: undefined, track: undefined, error: undefined })
  }

  playItem(track: Track, settings: Settings) {
    if (this.state.track?.id === track.id) {
      if (this.state.phase === 'paused') return this.resume()
      if (this.state.phase === 'playing' || this.state.phase === 'waiting' || this.state.phase === 'loading') return this.pause()
    }
    this.begin([track], 'single', settings)
  }

  playQueue(tracks: Track[], settings: Settings) {
    if (tracks.length) this.begin(tracks, 'queue', settings)
  }

  private begin(tracks: Track[], mode: 'single' | 'queue', settings: Settings) {
    this.cancel()
    this.tracks = tracks
    this.settings = { ...settings }
    this.update({ phase: 'loading', mode, total: tracks.length, error: undefined })
    this.play(0, 1)
  }

  private play(index: number, repetition: number) {
    this.cancel()
    const token = this.token
    const track = this.tracks[index]
    this.update({ phase: 'loading', track, index, repetition, error: undefined })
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
    } else if (index + 1 < this.tracks.length) {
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

  retry = () => {
    if (this.state.phase === 'error') this.play(this.state.index, this.state.repetition)
  }
}
