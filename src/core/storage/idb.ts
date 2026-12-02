const DB = 'languages'
const STORE = 'learning'
/** Bump with an `onupgradeneeded` migration when the learning store shape changes. */
const DB_VERSION = 1

async function withStore<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const open = indexedDB.open(DB, DB_VERSION)
    open.onupgradeneeded = () => { if (!open.result.objectStoreNames.contains(STORE)) open.result.createObjectStore(STORE) }
    open.onsuccess = () => resolve(open.result)
    open.onerror = () => reject(open.error)
  })
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = db.transaction(STORE, mode)
      const request = action(transaction.objectStore(STORE))
      transaction.oncomplete = () => resolve(request.result)
      transaction.onabort = () => reject(transaction.error)
    })
  } finally { db.close() }
}

export async function readRecord<T>(key: string, fallback: T): Promise<T> {
  try { return ((await withStore('readonly', (store) => store.get(key))) as T | undefined) ?? fallback }
  catch { return fallback }
}

export async function writeRecord(key: string, value: unknown) {
  try { await withStore('readwrite', (store) => store.put(value, key)) }
  catch { /* Learning remains available when browser storage is unavailable. */ }
}
