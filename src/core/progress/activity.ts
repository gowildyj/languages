import { audio } from '../audio/browser.ts'
import { progress } from './store.ts'

/** Counts each utterance once when it actually starts playing (not on resume, not on failure). */
let counted = 0
audio.subscribe(() => {
  const { phase, utterance, track, part } = audio.snapshot()
  if (phase !== 'playing' || !track || part !== 'original' || utterance === counted) return
  counted = utterance
  progress.recordPlay(track.id)
})
