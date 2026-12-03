/**
 * Publishes content changes as a pull request on the app repository: one commit with all files
 * on a new branch `content/csv-…`, then a PR into main. CI validates the PR; merging deploys.
 * Requires a token with Contents (read/write) and Pull requests (read/write) on the repository.
 */
export const CONTENT_REPO = { owner: 'gowildyj', repo: 'languages', base: 'main' } as const

export class PublishError extends Error {}

export function createPublisher(token: string, fetcher: typeof fetch = fetch, repo = CONTENT_REPO) {
  const root = `https://api.github.com/repos/${repo.owner}/${repo.repo}`
  async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
    let response: Response
    try {
      response = await fetcher(`${root}${path}`, {
        ...init, cache: 'no-store',
        headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}`, 'X-GitHub-Api-Version': '2022-11-28', ...(init.body ? { 'Content-Type': 'application/json' } : {}) },
      })
    } catch (error) {
      throw new PublishError('GitHub에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.', { cause: error })
    }
    if (response.status === 401) throw new PublishError('토큰이 올바르지 않거나 만료되었어요.')
    if (response.status === 403 || response.status === 404) throw new PublishError(`토큰에 ${repo.owner}/${repo.repo} 저장소 쓰기 권한(Contents, Pull requests)이 없어요.`)
    if (!response.ok) {
      const body = await response.json().catch(() => ({})) as { message?: string }
      throw new PublishError(`GitHub 오류 (${response.status}${body.message ? `: ${body.message}` : ''})`)
    }
    return response.json() as Promise<T>
  }
  return {
    async pullRequest(files: Map<string, string>, title: string, body: string) {
      if (!files.size) throw new PublishError('바뀐 파일이 없어요.')
      const head = await call<{ object: { sha: string } }>(`/git/ref/heads/${repo.base}`)
      const commit = await call<{ tree: { sha: string } }>(`/git/commits/${head.object.sha}`)
      const tree = await call<{ sha: string }>('/git/trees', {
        method: 'POST',
        body: JSON.stringify({ base_tree: commit.tree.sha, tree: [...files].map(([path, content]) => ({ path, mode: '100644', type: 'blob', content })) }),
      })
      const created = await call<{ sha: string }>('/git/commits', { method: 'POST', body: JSON.stringify({ message: title, tree: tree.sha, parents: [head.object.sha] }) })
      const stamp = new Date().toISOString().replace(/\D/g, '').slice(0, 14)
      const branch = `content/csv-${stamp}`
      await call('/git/refs', { method: 'POST', body: JSON.stringify({ ref: `refs/heads/${branch}`, sha: created.sha }) })
      const pr = await call<{ number: number; html_url: string }>('/pulls', { method: 'POST', body: JSON.stringify({ title, head: branch, base: repo.base, body }) })
      return { number: pr.number, url: pr.html_url, branch }
    },
  }
}
