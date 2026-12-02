import { Bookmark } from 'lucide-react'
import { progress } from '../../core/progress/store.ts'
import { useProgress } from '../../hooks/stores.ts'
import { cx } from '../ui/cx.ts'

export function FavoriteButton({ id, text }: { id: string; text: string }) {
  const { favorites, ready } = useProgress()
  const active = favorites.includes(id)
  return <button type="button" disabled={!ready} aria-pressed={active} aria-label={`${text} 즐겨찾기`}
    onClick={() => progress.toggleFavorite(id)}
    className={cx('grid size-11 shrink-0 place-items-center rounded-full transition-colors hover:bg-surface-2', active ? 'text-accent' : 'text-ink-3')}>
    <Bookmark size={19} fill={active ? 'currentColor' : 'none'} />
  </button>
}
