/**
 * Single shared playback state machine.
 *
 * Every start/end/error callback and every gap timer captures the current `token`;
 * any cancel (stop, new item, skip, pause during a gap) bumps the token so stale
 * events from a previous utterance or timer are ignored.
 *
 * In a queue, each item is a sequence of parts: optional Korean meaning before,
 * the original × repeats, optional Korean meaning after, then its example sentences (setting). Individual playback only
 * plays the original (× repeats).
 */
/** `gender`: the line is spoken by a man or a woman (e.g. Enchanté / Enchantée); picks a matching voice. */
export type Track = {
  id: string; locale: string; text: string; speechText?: string; voice?: number; translation?: string; gender?: 'male' | 'female'
  /** Example sentences read after the item in play-all when the `examples` setting is on. */
  examples?: { text: string; translation?: string }[]
}
export type Meaning = 'off' | 'before' | 'after'
export type Settings = { rate: number; repeats: number; gap: number; loop: boolean; shuffle: boolean; meaning: Meaning; examples: boolean }
export type Playback = { pause(): void; resume(): void; stop(): void }
export type StartTrack = (
  track: Track, rate: number, ready: () => void, ended: () => void, error: (message: string) => void,
) => Playback

export type Phase = 'idle' | 'loading' | 'playing' | 'waiting' | 'paused' | 'error'
/** Which part of the current item is (or was last) spoken. */
export type Part = 'original' | 'meaning-before' | 'meaning-after' | 'example'
export type Snapshot = {
  phase: Phase
  mode?: 'single' | 'queue'
  /** Identifies which list a queue was started from, so a page can tell whether "play all" is its own. */
  queueId?: string
  track?: Track
  index: number
  total: number
  repetition: number
  part: Part
  /** Index of the example being read when part is 'example'. */
  example?: number
  /** What is being read right now (the item, its Korean meaning or an example). */
  spoken?: { text: string; translation?: string; locale: string }
  /** Increments for every utterance started, so listeners can count plays without double-counting resumes. */
  utterance: number
  error?: string
}

type Step = { index: number; repetition: number; part: Part; example?: number }

export const MEANING_LOCALE = 'ko-KR'
const idle: Snapshot = { phase: 'idle', index: 0, total: 0, repetition: 0, part: 'original', utterance: 0 }
export const defaultSettings: Settings = { rate: 1, repeats: 1, gap: 1, loop: false, shuffle: false, meaning: 'off', examples: false }
export const isActive = (phase: Phase) => phase === 'playing' || phase === 'loading' || phase === 'waiting'

export class AudioEngine {
  private state = idle
  private tracks: Track[] = []
  private settings = defaultSettings
  private listeners = new Set<() => void>()
  private finishedListeners = new Set<(id: string) => void>()
  private playback?: Playback
  private timer?: ReturnType<typeof setTimeout>
  private token = 0
  private deadline = 0
  private remaining = 0
  private next?: Step
  private ordered = false

  private readonly start: StartTrack
  private readonly random: () => number

  constructor(start: StartTrack, random: () => number = Math.random) {
    this.start = start
    this.random = random
  }

  /** Random order for shuffle mode; `first` (if given) stays at the front. */
  private shuffled(tracks: Track[], first?: Track) {
    const rest = tracks.filter((track) => track !== first)
    for (let index = rest.length - 1; index > 0; index -= 1) {
      const swap = Math.floor(this.random() * (index + 1))
      ;[rest[index], rest[swap]] = [rest[swap], rest[index]]
    }
    return first ? [first, ...rest] : rest
  }

  snapshot = () => this.state
  queue = () => this.tracks
  /**
   * Called when a learning-language utterance has been spoken to the end: the item's ID, or
   * `<item>~ex<n>` for an example sentence. Korean meanings are not reported.
   */
  onFinished = (listener: (id: string) => void) => {
    this.finishedListeners.add(listener)
    return () => { this.finishedListeners.delete(listener) }
  }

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

  /**
   * `ordered`: the list's order is its meaning (a dialogue, a prepared card deck) — it is never
   * shuffled, even if the shuffle setting is on or switched on during playback.
   */
  playQueue(tracks: Track[], settings: Settings, queueId = 'queue', startIndex = 0, options: { ordered?: boolean } = {}) {
    if (!tracks.length) return
    this.ordered = options.ordered === true
    const index = Math.min(Math.max(0, startIndex), tracks.length - 1)
    if (this.shuffleOn(settings)) this.begin(this.shuffled(tracks, tracks[index]), 'queue', settings, queueId, 0)
    else this.begin(tracks, 'queue', settings, queueId, index)
  }

  private shuffleOn(settings: Settings = this.settings) {
    return settings.shuffle && !this.ordered
  }

  /** Applies new settings to the following utterances and gaps of the running session. */
  updateSettings(settings: Settings) {
    this.settings = { ...settings }
  }

  /** Jumps to an item of the running queue (used by skip and by tapping an item in the player). */
  jump(index: number) {
    if (this.state.mode !== 'queue' || index < 0 || index >= this.tracks.length) return
    this.play(this.firstStep(index))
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
    this.play(this.firstStep(index))
  }

  private meaning() {
    return this.state.mode === 'queue' ? this.settings.meaning : 'off'
  }

  private firstStep(index: number): Step {
    const track = this.tracks[index]
    return { index, repetition: 1, part: this.meaning() === 'before' && track?.translation ? 'meaning-before' : 'original' }
  }

  private begin(tracks: Track[], mode: 'single' | 'queue', settings: Settings, queueId?: string, index = 0) {
    this.cancel()
    this.tracks = tracks
    this.settings = { ...settings }
    this.update({ phase: 'loading', mode, queueId, total: tracks.length, error: undefined })
    this.play(this.firstStep(index))
  }

  private play({ index, repetition, part, example }: Step) {
    this.cancel()
    const token = this.token
    const track = this.tracks[index]
    const sentence = part === 'example' && example !== undefined ? track.examples?.[example] : undefined
    const spoken: Track = part === 'original' ? track
      : sentence ? { id: `${track.id}~ex${example}`, locale: track.locale, text: sentence.text, translation: sentence.translation, voice: track.voice }
        : { id: `${track.id}~meaning`, locale: MEANING_LOCALE, text: track.translation ?? '' }
    this.update({
      phase: 'loading', track, index, repetition, part, example, utterance: this.state.utterance + 1, error: undefined,
      spoken: { text: spoken.text, translation: sentence ? sentence.translation : track.translation, locale: spoken.locale },
    })
    const fail = (error: string) => {
      if (this.token !== token) return
      this.cancel()
      this.update({ phase: 'error', error })
    }
    try {
      const playback = this.start(spoken, this.settings.rate, () => {
        if (this.token === token && this.state.phase === 'loading') this.update({ phase: 'playing' })
      }, () => {
        if (this.token !== token) return
        if (part === 'original' || sentence) for (const listener of this.finishedListeners) listener(spoken.id)
        if (this.state.phase !== 'paused') this.advance()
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

  private nextItem(): Step | undefined {
    const { index, mode } = this.state
    if (mode !== 'queue') return undefined
    if (index + 1 < this.tracks.length) return this.firstStep(index + 1)
    if (!this.settings.loop) return undefined
    if (this.shuffleOn()) this.tracks = this.shuffled(this.tracks)
    return this.firstStep(0)
  }

  private advance() {
    const { index, repetition, part } = this.state
    const track = this.tracks[index]
    this.cancel()
    let next: Step | undefined
    const examples = this.state.mode === 'queue' && this.settings.examples ? track?.examples?.length ?? 0 : 0
    const example = this.state.example ?? 0
    if (part === 'meaning-before') next = { index, repetition: 1, part: 'original' }
    else if (part === 'original' && repetition < this.settings.repeats) next = { index, repetition: repetition + 1, part: 'original' }
    else if (part === 'original' && this.meaning() === 'after' && track?.translation) next = { index, repetition, part: 'meaning-after' }
    else if ((part === 'original' || part === 'meaning-after') && examples) next = { index, repetition, part: 'example', example: 0 }
    else if (part === 'example' && example + 1 < examples) next = { index, repetition, part: 'example', example: example + 1 }
    else next = this.nextItem()
    if (!next) {
      this.stop()
      return
    }
    this.next = next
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
      if (this.token === token) this.play(next)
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

  /**
   * Starts the current utterance again (the learner came back after the system cut speech off,
   * e.g. the screen locked). Keeps the queue position, repetition and part.
   */
  restart = () => {
    const { phase, track, index, repetition, part, example } = this.state
    if (track && (phase === 'loading' || phase === 'playing' || phase === 'error')) this.play({ index, repetition, part, example })
  }

  retry = () => {
    const { phase, track, index, repetition, part, example } = this.state
    if (phase === 'error' && track) this.play({ index, repetition, part, example })
  }
}
