import { useCallback, useEffect, useState } from 'react'
import { loadItemsByIds } from '../core/content/load.ts'
import type { Progress } from '../core/progress/store.ts'
import { useProgress } from './stores.ts'
import { useResource } from './useResource.ts'

export type ReviewKind = 'due' | 'favorites' | 'review' | 'both'
export const REVIEW_TITLES: Record<ReviewKind, string> = { due: '오늘 복습', favorites: '즐겨찾기', review: '모르는 항목', both: '즐겨찾기 + 모르는 항목' }
export const isReviewKind = (value: string | null | undefined): value is ReviewKind => value === 'due' || value === 'favorites' || value === 'review' || value === 'both'

/** Scheduled items that belong in today's review: marked 알아요 or 몰라요 (not quiet quiz-only schedules). */
const reviewed = (progress: Pick<Progress, 'marks'>, id: string) => progress.marks[id] === 'review' || progress.marks[id] === 'known'

/**
 * Items whose spaced-repetition review is due now, earliest first. Items marked unknown before
 * SRS existed (no schedule yet) count as due today.
 */
export function dueIds(progress: Pick<Progress, 'marks' | 'srs'>, now = Date.now()) {
  const srs = progress.srs ?? {}
  const scheduled = Object.entries(srs).filter(([id, entry]) => entry.due <= now && reviewed(progress, id)).sort(([, a], [, b]) => a.due - b.due).map(([id]) => id)
  const legacy = Object.keys(progress.marks).filter((id) => progress.marks[id] === 'review' && !srs[id])
  return [...new Set([...scheduled, ...legacy])]
}

/** When the next not-yet-due review is, and how many items it holds. */
export function nextReview(progress: Pick<Progress, 'marks' | 'srs'>, ids: (id: string) => boolean, now = Date.now()) {
  const upcoming = Object.entries(progress.srs ?? {}).filter(([id, entry]) => entry.due > now && ids(id) && reviewed(progress, id)).map(([, entry]) => entry.due)
  if (!upcoming.length) return undefined
  const first = Math.min(...upcoming)
  const day = new Date(first).toDateString()
  return { at: first, count: upcoming.filter((due) => new Date(due).toDateString() === day).length }
}

export function reviewIds(progress: Pick<Progress, 'favorites' | 'marks' | 'srs'>, kind: ReviewKind) {
  if (kind === 'due') return dueIds(progress)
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
export function reviewIdsIn(config: { modules: { units: { id: string }[] }[] }, progress: Pick<Progress, 'favorites' | 'marks' | 'srs'>, kind: ReviewKind) {
  const units = config.modules.flatMap((module) => module.units)
  return reviewIds(progress, kind).filter((id) => units.some((unit) => id.startsWith(`${unit.id}-`)))
}
