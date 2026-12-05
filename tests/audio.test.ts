import assert from 'node:assert/strict'
import { test } from 'node:test'
import { AudioEngine, defaultSettings } from '../src/core/audio/engine.ts'
import type { Track } from '../src/core/audio/engine.ts'

const a: Track = { id: 'a', locale: 'th-TH', text: 'น้ำ' }
const b: Track = { id: 'b', locale: 'th-TH', text: 'กาแฟ' }
const settings = { ...defaultSettings, gap: 1 }

function fixture() {
  const calls: string[] = []
  const operations: { end: () => void; fail: (message: string) => void; ready: () => void }[] = []
  const engine = new AudioEngine((track, rate, ready, end, fail) => {
    calls.push(`play:${track.id}:${rate}`)
    operations.push({ end, fail, ready })
    ready()
    return {
      pause: () => calls.push(`pause:${track.id}`),
      resume: () => { calls.push(`resume:${track.id}`); ready() },
      stop: () => calls.push(`stop:${track.id}`),
    }
  })
  return { engine, calls, operations }
}

test('a new item cancels a pending repeat and ignores stale events', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] })
  const { engine, calls, operations } = fixture()
  engine.playItem(a, { ...settings, repeats: 3 })
  operations[0].end()
  assert.equal(engine.snapshot().phase, 'waiting')
  engine.playItem(b, settings)
  operations[0].fail('stale')
  operations[0].end()
  t.mock.timers.tick(5000)
  assert.equal(engine.snapshot().track?.id, 'b')
  assert.deepEqual(calls, ['play:a:1', 'stop:a', 'play:b:1'])
})

test('same item pauses, resumes, and replays after completion', () => {
  const { engine, calls, operations } = fixture()
  engine.playItem(a, settings)
  engine.playItem(a, settings)
  assert.equal(engine.snapshot().phase, 'paused')
  engine.playItem(a, settings)
  assert.equal(engine.snapshot().phase, 'playing')
  operations[0].end()
  assert.equal(engine.snapshot().phase, 'idle')
  engine.playItem(a, settings)
  assert.deepEqual(calls, ['play:a:1', 'pause:a', 'resume:a', 'stop:a', 'play:a:1'])
})

test('queue applies speed, repeats and gaps before advancing and loops', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] })
  const { engine, calls, operations } = fixture()
  engine.playQueue([a, b], { ...settings, repeats: 3, loop: true, rate: 0.75 })
  for (let index = 0; index < 6; index += 1) {
    operations[index].end()
    t.mock.timers.tick(1000)
  }
  assert.deepEqual(calls.filter((call) => call.startsWith('play')), [
    'play:a:0.75', 'play:a:0.75', 'play:a:0.75', 'play:b:0.75', 'play:b:0.75', 'play:b:0.75', 'play:a:0.75',
  ])
})

test('pausing a gap preserves its remaining time', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] })
  const { engine, operations } = fixture()
  engine.playQueue([a, b], settings)
  operations[0].end()
  t.mock.timers.tick(300)
  engine.pause()
  t.mock.timers.tick(3000)
  assert.equal(engine.snapshot().phase, 'paused')
  engine.resume()
  t.mock.timers.tick(699)
  assert.equal(engine.snapshot().track?.id, 'a')
  t.mock.timers.tick(1)
  assert.equal(engine.snapshot().track?.id, 'b')
})

test('rapid switches and retry affect only the latest playback', () => {
  const { engine, operations } = fixture()
  engine.playItem(a, settings)
  engine.playItem(b, settings)
  engine.playItem(a, settings)
  operations[1].fail('stale')
  operations[2].fail('offline')
  assert.equal(engine.snapshot().phase, 'error')
  assert.equal(engine.snapshot().error, 'offline')
  engine.retry()
  assert.equal(engine.snapshot().phase, 'playing')
  operations[3].end()
  assert.equal(engine.snapshot().phase, 'idle')
})

test('individual playback stops after its repeats and never advances', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] })
  const { engine, calls, operations } = fixture()
  engine.playItem(a, { ...settings, repeats: 3 })
  for (let index = 0; index < 3; index += 1) {
    operations[index].end()
    t.mock.timers.tick(1000)
  }
  assert.equal(engine.snapshot().phase, 'idle')
  assert.deepEqual(calls.filter((call) => call.startsWith('play')), ['play:a:1', 'play:a:1', 'play:a:1'])
})

test('queue tracks its id, skips both ways and stops at the end without loop', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] })
  const { engine, operations } = fixture()
  engine.playQueue([a, b], settings, 'th/sentences', 1)
  assert.equal(engine.snapshot().queueId, 'th/sentences')
  assert.equal(engine.snapshot().track?.id, 'b')
  engine.skip(1)
  assert.equal(engine.snapshot().track?.id, 'b', 'no wrap without loop')
  engine.skip(-1)
  assert.equal(engine.snapshot().track?.id, 'a')
  operations.at(-1)!.end()
  t.mock.timers.tick(1000)
  operations.at(-1)!.end()
  assert.equal(engine.snapshot().phase, 'idle')
  assert.equal(engine.snapshot().queueId, undefined)
})

test('settings changed mid-session apply to the next repetition', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] })
  const { engine, calls, operations } = fixture()
  engine.playQueue([a, b], settings)
  engine.updateSettings({ ...settings, rate: 1.5, repeats: 2 })
  operations[0].end()
  t.mock.timers.tick(1000)
  assert.deepEqual(calls.filter((call) => call.startsWith('play')), ['play:a:1', 'play:a:1.5'])
})

test('shuffle keeps the chosen start track first and plays every track once', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] })
  const calls: string[] = []
  const ends: (() => void)[] = []
  const tracks = ['a', 'b', 'c', 'd'].map((id) => ({ id, locale: 'fr-FR', text: id }))
  const engine = new AudioEngine((track, _rate, ready, end) => { calls.push(track.id); ends.push(end); ready(); return { pause() {}, resume() {}, stop() {} } }, () => 0)
  engine.playQueue(tracks, { ...settings, gap: 0, shuffle: true }, 'q', 2)
  for (let index = 0; index < 4; index += 1) { ends[index](); t.mock.timers.tick(0) }
  assert.equal(calls[0], 'c')
  assert.deepEqual([...calls].sort(), ['a', 'b', 'c', 'd'])
  assert.equal(engine.snapshot().phase, 'idle')
})

test('play all can read the Korean meaning before or after each item; single taps never do', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] })
  const spoken: string[] = []
  const ends: (() => void)[] = []
  const engine = new AudioEngine((track, _rate, ready, end) => { spoken.push(`${track.locale}:${track.text}`); ends.push(end); ready(); return { pause() {}, resume() {}, stop() {} } })
  const water = { id: 'w', locale: 'zh-CN', text: '水', translation: '물' }
  const tea = { id: 't', locale: 'zh-CN', text: '茶', translation: '차' }
  engine.playQueue([water, tea], { ...settings, gap: 0, repeats: 2, meaning: 'before' }, 'q')
  for (let index = 0; index < 6; index += 1) { assert.ok(ends[index], `utterance ${index}`); ends[index](); t.mock.timers.tick(0) }
  assert.deepEqual(spoken, ['ko-KR:물', 'zh-CN:水', 'zh-CN:水', 'ko-KR:차', 'zh-CN:茶', 'zh-CN:茶'])
  assert.equal(engine.snapshot().phase, 'idle')

  spoken.length = 0
  engine.playItem(water, { ...settings, meaning: 'after' })
  ends.at(-1)!()
  t.mock.timers.tick(5000)
  assert.deepEqual(spoken, ['zh-CN:水'])
})

test('meaning after: original × repeats, then Korean, and the part is exposed', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] })
  const ends: (() => void)[] = []
  const engine = new AudioEngine((_track, _rate, ready, end) => { ends.push(end); ready(); return { pause() {}, resume() {}, stop() {} } })
  engine.playQueue([{ id: 'w', locale: 'zh-CN', text: '水', translation: '물' }], { ...settings, gap: 0, meaning: 'after' }, 'q')
  assert.equal(engine.snapshot().part, 'original')
  ends[0](); t.mock.timers.tick(0)
  assert.equal(engine.snapshot().part, 'meaning-after')
  assert.equal(engine.snapshot().track?.id, 'w', 'the item stays current while its meaning is read')
})

test('play all reads example sentences after the item when enabled; never for single taps', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] })
  const spoken: string[] = []
  const ends: (() => void)[] = []
  const engine = new AudioEngine((track, _rate, ready, end) => { spoken.push(track.text); ends.push(end); ready(); return { pause() {}, resume() {}, stop() {} } })
  const water = { id: 'w', locale: 'zh-CN', text: '水', translation: '물', examples: [{ text: '我想喝水。', translation: '물 마시고 싶어요.' }, { text: '水很冷。' }] }
  const tea = { id: 't', locale: 'zh-CN', text: '茶', translation: '차' }
  engine.playQueue([water, tea], { ...settings, gap: 0, repeats: 2, meaning: 'after', examples: true }, 'q')
  for (let index = 0; index < 8; index += 1) {
    if (index === 3) {
      assert.equal(engine.snapshot().part, 'example')
      assert.equal(engine.snapshot().spoken?.text, '我想喝水。')
      assert.equal(engine.snapshot().spoken?.translation, '물 마시고 싶어요.')
    }
    ends[index](); t.mock.timers.tick(0)
  }
  assert.deepEqual(spoken, ['水', '水', '물', '我想喝水。', '水很冷。', '茶', '茶', '차'])
  assert.equal(engine.snapshot().phase, 'idle')

  spoken.length = 0
  engine.playItem(water, { ...settings, examples: true })
  ends.at(-1)!(); t.mock.timers.tick(5000)
  assert.deepEqual(spoken, ['水'])
})

test('ordered lists (dialogues) never shuffle, even with shuffle on or switched on mid-play', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] })
  const spoken: string[] = []
  const ends: (() => void)[] = []
  const lines = ['a', 'b', 'c', 'd'].map((id) => ({ id, locale: 'fr-FR', text: id }))
  // A "random" source that would reverse the order if shuffling were applied.
  const engine = new AudioEngine((track, _rate, ready, end) => { spoken.push(track.text); ends.push(end); ready(); return { pause() {}, resume() {}, stop() {} } }, () => 0)
  engine.playQueue(lines, { ...settings, gap: 0, shuffle: true, loop: true }, 'dialogue', 0, { ordered: true })
  engine.updateSettings({ ...settings, gap: 0, shuffle: true, loop: true })
  for (let index = 0; index < 8; index += 1) { ends[index](); t.mock.timers.tick(0) }
  assert.deepEqual(spoken.slice(0, 8), ['a', 'b', 'c', 'd', 'a', 'b', 'c', 'd'])
  engine.stop()

  spoken.length = 0
  engine.playQueue(lines, { ...settings, gap: 0, shuffle: true }, 'words', 0)
  for (let index = 0; index < 4; index += 1) { ends.at(-1)!(); t.mock.timers.tick(0) }
  assert.notDeepEqual(spoken, ['a', 'b', 'c', 'd'])
})

test('finished utterances are reported for originals and examples, never for meanings, skips or failures', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] })
  const ends: (() => void)[] = []
  const fails: ((message: string) => void)[] = []
  const engine = new AudioEngine((_track, _rate, ready, end, fail) => { ends.push(end); fails.push(fail); ready(); return { pause() {}, resume() {}, stop() {} } }, () => 0)
  const finished: string[] = []
  engine.onFinished((id) => finished.push(id))
  const word = { id: 'w', locale: 'fr-FR', text: 'l’eau', translation: '물', examples: [{ text: 'Une bouteille d’eau.', translation: '물 한 병.' }] }
  engine.playQueue([word, { id: 'x', locale: 'fr-FR', text: 'le pain' }], { ...settings, gap: 0, meaning: 'after', examples: true }, 'q')
  ends[0](); t.mock.timers.tick(0) // original
  ends[1](); t.mock.timers.tick(0) // Korean meaning
  ends[2](); t.mock.timers.tick(0) // example
  assert.deepEqual(finished, ['w', 'w~ex0'])
  fails[3]('오류') // second item fails → not studied
  engine.playItem(a, settings)
  engine.playItem(b, settings) // a was interrupted before its end
  ends.at(-1)!()
  assert.deepEqual(finished, ['w', 'w~ex0', 'b'])
})

test('restart says the current queue step again (after the system cut speech off)', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] })
  const spoken: string[] = []
  const ends: (() => void)[] = []
  const engine = new AudioEngine((track, _rate, ready, end) => { spoken.push(track.id); ends.push(end); ready(); return { pause() {}, resume() {}, stop() {} } }, () => 0)
  engine.playQueue([a, b], { ...settings, gap: 0, repeats: 2 }, 'q')
  ends[0](); t.mock.timers.tick(0) // a, repetition 2 starts
  engine.restart()
  assert.deepEqual(spoken, ['a', 'a', 'a'])
  assert.equal(engine.snapshot().repetition, 2)
  ends[1]() // the cut-off utterance's late end event is ignored
  assert.deepEqual(spoken, ['a', 'a', 'a'])
  ends[2](); t.mock.timers.tick(0)
  assert.deepEqual(spoken, ['a', 'a', 'a', 'b'])
})
