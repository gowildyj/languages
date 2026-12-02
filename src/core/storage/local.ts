const version = 1

/** Versioned localStorage access; silently degrades when storage is blocked. */
export function readLocal(key: string): unknown {
  try {
    const value = JSON.parse(localStorage.getItem(`languages:${key}`) ?? 'null')
    return value?.version === version ? value.data : undefined
  } catch { return undefined }
}

export function writeLocal(key: string, data: unknown) {
  try { localStorage.setItem(`languages:${key}`, JSON.stringify({ version, data })) } catch { /* Storage unavailable. */ }
}
