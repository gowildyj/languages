import { Search, X } from 'lucide-react'

export function SearchField({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  return <label className="flex min-h-12 items-center gap-2.5 rounded-2xl border-2 border-line bg-bg-2 px-4 text-ink-3 focus-within:border-primary focus-within:bg-surface">
    <Search size={19} strokeWidth={2.3} />
    <input type="search" value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} aria-label={placeholder}
      className="min-w-0 flex-1 bg-transparent text-base font-medium text-ink outline-none placeholder:text-ink-3 [&::-webkit-search-cancel-button]:hidden" />
    {value && <button type="button" onClick={() => onChange('')} aria-label="검색어 지우기" className="icon-btn -mr-3 size-10"><X size={18} /></button>}
  </label>
}
