import { useCallback, useEffect, useState } from 'react'

export type Resource<T> = { value?: T; error?: boolean; retry: () => void }

/** Loads `loader(key)` whenever key changes; stale responses are discarded. */
export function useResource<K, T>(key: K | undefined, loader: (key: K) => Promise<T>): Resource<T> {
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState<{ key: K; revision: number; value?: T; error?: boolean }>()
  useEffect(() => {
    if (key === undefined) return
    let alive = true
    loader(key).then(
      (value) => { if (alive) setResult({ key, revision, value }) },
      () => { if (alive) setResult({ key, revision, error: true }) },
    )
    return () => { alive = false }
  }, [key, loader, revision])
  const current = result && result.key === key && result.revision === revision ? result : undefined
  const retry = useCallback(() => setRevision((value) => value + 1), [])
  return { value: current?.value, error: current?.error, retry }
}
