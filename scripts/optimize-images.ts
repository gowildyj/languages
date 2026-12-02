import { execFileSync } from 'node:child_process'

const [input, name] = process.argv.slice(2)
if (!input || !name || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)) {
  throw new Error('사용법: npm run optimize-image -- <원본 이미지> <이미지 ID>')
}
execFileSync('ffmpeg', [
  '-n', '-loglevel', 'error', '-i', input, '-frames:v', '1',
  '-vf', "scale='min(640,iw)':-1", '-c:v', 'libwebp', '-quality', '82', `public/media/images/${name}.webp`,
], { stdio: 'inherit' })
