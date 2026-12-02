import type { Language } from '../../types/content.ts'
import { cx } from './cx.ts'

/** Round badge with the language's representative letter in its identity colour. */
export function LanguageBadge({ language, size = 'md' }: { language: Pick<Language, 'locale' | 'mark'>; size?: 'sm' | 'md' | 'lg' }) {
  return <span aria-hidden data-lang={language.locale} lang={language.locale}
    className={cx('study-text grid shrink-0 place-items-center rounded-full bg-accent font-bold text-white',
      size === 'sm' ? 'size-7 text-[13px]' : size === 'md' ? 'size-10 text-lg' : 'size-14 text-[26px]')}>
    {language.mark}
  </span>
}
