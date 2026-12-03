import { execFileSync } from 'node:child_process'

/**
 * Prepares a learning image: centre-crops to a square, resizes to 800×800 and encodes WebP.
 * Usage: npm run optimize-image -- <source image> <image id> [--force]
 * See docs/images.md for how images are framed in lists and flashcards.
 */
const args = process.argv.slice(2)
const force = args.includes('--force')
const [input, name] = args.filter((arg) => arg !== '--force')
if (!input || !name || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)) {
  throw new Error('사용법: npm run optimize-image -- <원본 이미지> <이미지 ID> [--force]')
}
execFileSync('ffmpeg', [
  force ? '-y' : '-n', '-loglevel', 'error', '-i', input, '-frames:v', '1',
  '-vf', "crop='min(iw,ih)':'min(iw,ih)',scale=800:800:flags=lanczos",
  '-c:v', 'libwebp', '-quality', '80', `public/media/images/${name}.webp`,
], { stdio: 'inherit' })
console.log(`public/media/images/${name}.webp (800×800) — JSON에는 "media/images/${name}.webp"로 적으세요.`)
