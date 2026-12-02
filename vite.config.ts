import { execSync } from 'node:child_process'
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/** Build identity: the commit (CI sets GITHUB_SHA) plus build time, so every deploy has a new version. */
function buildVersion() {
  let commit = process.env.GITHUB_SHA?.slice(0, 7)
  if (!commit) {
    try { commit = execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() } catch { commit = 'local' }
  }
  const builtAt = new Date().toISOString()
  return { version: `${commit}-${builtAt.replace(/\D/g, '').slice(0, 12)}`, commit, builtAt }
}
const build = buildVersion()

/** Emits version.json next to index.html; the app polls it to detect a newer deploy. */
const versionFile = (): Plugin => ({
  name: 'version-file',
  apply: 'build',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify(build) })
  },
})

export default defineConfig({
  base: '/languages/',
  define: {
    __APP_VERSION__: JSON.stringify(build.version),
    __APP_COMMIT__: JSON.stringify(build.commit),
    __APP_BUILT_AT__: JSON.stringify(build.builtAt),
  },
  plugins: [react(), tailwindcss(), versionFile()],
})
