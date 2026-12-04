import { flagUrl } from '../../core/content/load.ts'
import type { Language } from '../../types/content.ts'
import { cx } from './cx.ts'

/** Round flag with the same neutral ring for every language. The flag comes from data (pt-PT and pt-BR get different flags). */
export function LanguageFlag({ language, size = 'md' }: { language: Pick<Language, 'flag' | 'locale' | 'color'>; size?: 'sm' | 'md' | 'lg' }) {
  return <img src={flagUrl(language.flag)} alt="" aria-hidden width={40} height={40}
    className={cx('shrink-0 rounded-full object-cover', size === 'sm' ? 'size-7 ring-2' : size === 'md' ? 'size-10 ring-[3px]' : 'size-14 ring-[3px]', 'ring-line')} />
}
