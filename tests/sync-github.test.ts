import assert from 'node:assert/strict'
import { test } from 'node:test'
import { progress } from '../src/core/progress/store.ts'
import { SYNC_FILE } from '../src/core/sync/gist.ts'
import { sync } from '../src/core/sync/controller.ts'

/** In-memory stand-in for the GitHub Gist API. */
function fakeGitHub(token: string) {
  const gists = new Map<string, string>()
  let writes = 0
  const fetcher = async (input: string | URL | Request, init: RequestInit = {}) => {
    const url = new URL(String(input))
    const auth = new Headers(init.headers).get('Authorization')
    const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
    if (auth !== `Bearer ${token}`) return json(401, { message: 'Bad credentials' })
    const files = (content: string) => ({ [SYNC_FILE]: { content, truncated: false } })
    if (url.pathname === '/gists' && (init.method ?? 'GET') === 'GET') return json(200, [...gists].map(([id, content]) => ({ id, files: files(content) })))
    if (url.pathname === '/gists' && init.method === 'POST') {
      const body = JSON.parse(String(init.body))
      assert.equal(body.public, false, 'sync gist must be secret')
      gists.set('g1', body.files[SYNC_FILE].content)
      return json(201, { id: 'g1', files: files(gists.get('g1')!) })
    }
    const id = url.pathname.split('/')[2]
    if (!gists.has(id)) return json(404, {})
    if (init.method === 'PATCH') { writes += 1; gists.set(id, JSON.parse(String(init.body)).files[SYNC_FILE].content) }
    return json(200, { id, files: files(gists.get(id)!) })
  }
  return { gists, fetcher, writes: () => writes }
}

test('connect creates a secret gist, merges another device and skips needless uploads', async () => {
  const github = fakeGitHub('ghp_test')
  const original = globalThis.fetch
  globalThis.fetch = github.fetcher as typeof fetch
  try {
    await assert.rejects(sync.connect('wrong'), /토큰이 올바르지 않거나/)
    assert.equal(sync.get().configured, false)

    await progress.whenReady()
    progress.toggleFavorite('fr-vocabulary-food-water')
    await sync.connect('ghp_test')
    assert.equal(sync.get().status, 'ok')
    const uploaded = JSON.parse(github.gists.get('g1')!)
    assert.deepEqual(uploaded.learning.favorites, ['fr-vocabulary-food-water'])

    // Another device favourites something and un-favourites water later.
    const other = { ...uploaded.learning, favorites: ['zh-vocabulary-food-water'], stamps: { 'fav:zh-vocabulary-food-water': Date.now() + 10, 'fav:fr-vocabulary-food-water': Date.now() + 20 } }
    github.gists.set('g1', JSON.stringify({ ...uploaded, learning: other }))
    await sync.now()
    assert.deepEqual(progress.get().favorites, ['zh-vocabulary-food-water'])

    const writes = github.writes()
    await sync.now()
    assert.equal(github.writes(), writes, 'nothing changed → no upload')

    sync.disconnect()
    assert.equal(sync.get().configured, false)
  } finally {
    globalThis.fetch = original
  }
})
