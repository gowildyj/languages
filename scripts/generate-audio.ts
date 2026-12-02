import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtemp, mkdir, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { audioManifest, contentFiles, exists } from './content-files.ts'

const useCloud = process.argv.includes('--google')
const espeak = process.env.LANGUAGES_ESPEAK ?? 'espeak-ng'
const token = useCloud ? execFileSync('gcloud', ['auth', 'application-default', 'print-access-token'], { encoding: 'utf8' }).trim() : ''
const project = process.env.LANGUAGES_GOOGLE_PROJECT
if (useCloud && !project) throw new Error('LANGUAGES_GOOGLE_PROJECT가 필요합니다.')
const localVoices = { 'th-TH': 'th', 'ru-RU': 'ru', 'fr-FR': 'fr-fr', 'zh-CN': 'cmn' }
type Entry = Awaited<ReturnType<typeof audioManifest>>['entries'][string]
const current = await audioManifest()
const entries: Record<string, Entry> = {}
const temp = await mkdtemp('public/media/audio/.generate-')

try {
  for (const item of await contentFiles()) {
    const text = item.speechText ?? item.text
    const localVoice = localVoices[item.locale] + (item.speaker === '손님' ? '+f3' : '')
    const voice = useCloud ? process.env[`LANGUAGES_VOICE_${item.locale.replace('-', '_').toUpperCase()}`] : `espeak-ng:${localVoice}`
    if (!voice) throw new Error(`${item.locale}의 Chirp 3 HD 음성 이름을 설정해 주세요.`)
    const hash = createHash('sha256').update(JSON.stringify({ text, locale: item.locale, voice, encoding: 'MP3', speed: useCloud ? undefined : 135 })).digest('hex')
    const path = `media/audio/${item.locale}/${item.audioRef}.mp3`
    const out = join('public', path)
    const previous = entries[item.audioRef] ?? current.entries[item.audioRef]
    if (entries[item.audioRef] && previous.hash !== hash) throw new Error(`서로 다른 음성 입력이 음원 ID를 공유합니다: ${item.audioRef}`)
    entries[item.audioRef] = { path, locale: item.locale, hash, voice }
    if (previous?.hash === hash && await exists(path)) continue

    await mkdir(dirname(out), { recursive: true })
    const mp3 = join(temp, 'sample.mp3')
    if (useCloud) {
      const response = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'X-Goog-User-Project': project!, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          input: { text }, voice: { languageCode: item.locale, name: voice }, audioConfig: { audioEncoding: 'MP3' },
        }),
      })
      if (!response.ok) throw new Error(`Google TTS 오류 (${response.status}): ${item.id}`)
      const { audioContent } = await response.json() as { audioContent?: string }
      if (!audioContent) throw new Error(`빈 음원: ${item.id}`)
      await writeFile(mp3, Buffer.from(audioContent, 'base64'))
    } else {
      const wav = join(temp, 'sample.wav')
      execFileSync(espeak, ['-v', localVoice, '-s', '135', '-w', wav, text])
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', wav, '-codec:a', 'libmp3lame', '-b:a', '48k', mp3])
    }
    await rename(mp3, out)
  }
  await writeFile('public/media/audio/manifest.json', JSON.stringify({ schemaVersion: 1, entries }, null, 2) + '\n')
} finally {
  await rm(temp, { recursive: true, force: true })
}
