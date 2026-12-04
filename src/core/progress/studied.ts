import { canonicalHskId } from './hsk-migration.ts'

/** Letters (문자) count toward the streak but not toward the learned total or the daily goal. */
export const isLetterId = (id: string) => id.split('-')[1] === 'alphabet'
const STUDIED_DAYS = 30
/** Keeps only the most recent days, with unique (HSK-migrated) IDs. */
export function sanitizeStudied(value: unknown): Record<string, string[]> | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined
  const entries = Object.entries(value)
    .filter(([day, ids]) => /^\d{4}-\d{2}-\d{2}$/.test(day) && Array.isArray(ids))
    .map(([day, ids]) => [day, [...new Set((ids as unknown[]).filter((id): id is string => typeof id === 'string').map(canonicalHskId))]] as [string, string[]])
    .sort(([a], [b]) => b.localeCompare(a)).slice(0, STUDIED_DAYS)
  return Object.fromEntries(entries)
}
export function mergeStudied(a: Record<string, string[]> | undefined, b: Record<string, string[]> | undefined) {
  if (!a && !b) return undefined
  const merged: Record<string, string[]> = { ...a }
  for (const [day, ids] of Object.entries(b ?? {})) merged[day] = [...new Set([...(merged[day] ?? []), ...ids])].sort()
  return sanitizeStudied(merged)
}
