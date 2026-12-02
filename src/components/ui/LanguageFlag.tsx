import { languageColor } from '../../core/content/colors.ts'
import { flagUrl } from '../../core/content/load.ts'
import type { Language } from '../../types/content.ts'
import { cx } from './cx.ts'

/**
 * Round flag ringed in the language's identity colour. The flag comes from data (pt-PT and pt-BR
 * get different flags); the colour is `color` from data or derived from the locale.
 */
export function LanguageFlag({ language, size = 'md' }: { language: Pick<Language, 'flag' | 'locale' | 'color'>; size?: 'sm' | 'md' | 'lg' }) {
  return <img src={flagUrl(language.flag)} alt="" aria-hidden width={40} height={40}
    style={{ '--tw-ring-color': languageColor(language.locale, language.color) } as React.CSSProperties}
    className={cx('shrink-0 rounded-full object-cover', size === 'sm' ? 'size-7 ring-2' : size === 'md' ? 'size-10 ring-[3px]' : 'size-14 ring-[3px]', 'ring-offset-2 ring-offset-surface')} />
}
