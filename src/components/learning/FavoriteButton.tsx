import { Star } from 'lucide-react'
import { progress } from '../../core/progress/store.ts'
import { useProgress } from '../../hooks/stores.ts'
import { cx } from '../ui/cx.ts'

export function FavoriteButton({ id, text }: { id: string; text: string }) {
  const { favorites, ready } = useProgress()
  const active = favorites.includes(id)
  return <button type="button" disabled={!ready} aria-pressed={active} aria-label={`${text} 즐겨찾기`}
    onClick={() => progress.toggleFavorite(id)} className={cx('icon-btn', active ? '!text-[#f5a300]' : '!text-ink-3')}>
    <Star size={21} fill={active ? 'currentColor' : 'none'} strokeWidth={2} />
  </button>
}
