import { audio } from '../audio/browser.ts'
import { progress } from './store.ts'

/** An item counts as studied once its learning-language audio has played to the end (not on start, skip or failure). */
audio.onFinished((id) => progress.recordStudy(id))
