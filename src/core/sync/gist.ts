/**
 * Minimal GitHub Gist client. Learning records live in one *secret* gist owned by the learner,
 * not in the public app repository (that would publish them and redeploy the site on each save).
 */
export const SYNC_FILE = 'languages-progress.json'
const DESCRIPTION = 'Languages 학습 기록 (기기 동기화용, 직접 수정하지 마세요)'
const API = 'https://api.github.com'

export class SyncError extends Error {}

type GistFile = { content?: string; truncated?: boolean; raw_url?: string }
type Gist = { id: string; files: Record<string, GistFile>; html_url?: string }

async function api<T>(token: string, path: string, init: RequestInit = {}, fetcher: typeof fetch = fetch): Promise<T> {
  let response: Response
  try {
    response = await fetcher(`${API}${path}`, {
      ...init,
      cache: 'no-store',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      },
    })
  } catch (error) {
    throw new SyncError('GitHub에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.', { cause: error })
  }
  if (response.status === 401) throw new SyncError('토큰이 올바르지 않거나 만료되었어요.')
  if (response.status === 403 || response.status === 404) throw new SyncError('토큰에 Gist 권한이 없거나 동기화 파일을 찾을 수 없어요.')
  if (!response.ok) throw new SyncError(`GitHub 오류 (${response.status})`)
  return response.json() as Promise<T>
}

export function createGistClient(token: string, fetcher: typeof fetch = fetch) {
  const call = <T>(path: string, init?: RequestInit) => api<T>(token, path, init, fetcher)
  return {
    /** Finds the sync gist among the learner's gists (first 300). */
    async find(): Promise<string | undefined> {
      for (let page = 1; page <= 3; page += 1) {
        const gists = await call<Gist[]>(`/gists?per_page=100&page=${page}`)
        const match = gists.find((gist) => SYNC_FILE in gist.files)
        if (match) return match.id
        if (gists.length < 100) return undefined
      }
      return undefined
    },
    async create(content: string): Promise<string> {
      const gist = await call<Gist>('/gists', { method: 'POST', body: JSON.stringify({ description: DESCRIPTION, public: false, files: { [SYNC_FILE]: { content } } }) })
      return gist.id
    },
    async read(id: string): Promise<string | undefined> {
      const gist = await call<Gist>(`/gists/${id}`)
      const file = gist.files[SYNC_FILE]
      if (!file) return undefined
      if (file.truncated && file.raw_url) return (await fetcher(file.raw_url, { cache: 'no-store' })).text()
      return file.content
    },
    async write(id: string, content: string): Promise<void> {
      await call(`/gists/${id}`, { method: 'PATCH', body: JSON.stringify({ files: { [SYNC_FILE]: { content } } }) })
    },
  }
}
