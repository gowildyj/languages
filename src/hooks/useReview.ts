import { useCallback, useEffect, useState } from 'react'
import { loadItemsByIds } from '../core/content/load.ts'
import type { Progress } from '../core/progress/store.ts'
import { useProgress } from './stores.ts'
import { useResource } from './useResource.ts'

export type ReviewKind = 'favorites' | 'review' | 'both'
export const REVIEW_TITLES: Record<ReviewKind, string> = { favorites: '즐겨찾기', review: '모르는 항목', both: '즐겨찾기 + 모르는 항목' }
export const isReviewKind = (value: string | null | undefined): value is ReviewKind => value === 'favorites' || value === 'review' || value === 'both'

export function reviewIds(progress: Pick<Progress, 'favorites' | 'marks'>, kind: ReviewKind) {
  const unknown = Object.keys(progress.marks).filter((id) => progress.marks[id] === 'review')
  const ids = kind === 'favorites' ? progress.favorites : kind === 'review' ? unknown : [...progress.favorites, ...unknown]
  return [...new Set(ids)]
}

/**
 * Items saved for review in one language. The ID list is captured once when learning records
 * are ready, so rating cards during a session (which changes marks) doesn't reload the deck.
 */
export function useReviewItems(locale: string | undefined, kind: ReviewKind | undefined) {
  const progress = useProgress()
  const [key, setKey] = useState<string>()
  useEffect(() => {
    if (!progress.ready || !locale || !kind || key !== undefined) return
    setKey(`${locale}|${reviewIds(progress, kind).join(',')}`)
  }, [progress, locale, kind, key])
  const loader = useCallback(async (value: string) => {
    const [loc, joined] = value.split('|')
    return loadItemsByIds(loc, joined ? joined.split(',') : [])
  }, [])
  return useResource(key, loader)
}

/** Saved IDs that belong to this language (by unit-ID prefix), without loading any unit files. */
export function reviewIdsIn(config: { modules: { units: { id: string }[] }[] }, progress: Pick<Progress, 'favorites' | 'marks'>, kind: ReviewKind) {
  const units = config.modules.flatMap((module) => module.units)
  return reviewIds(progress, kind).filter((id) => units.some((unit) => id.startsWith(`${unit.id}-`)))
}
