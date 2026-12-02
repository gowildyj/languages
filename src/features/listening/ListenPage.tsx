import { Pause, Play, SkipBack, SkipForward, Square } from 'lucide-react'
import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PageHeader } from '../../components/layout/PageHeader.tsx'
import { AudioButton } from '../../components/learning/AudioButton.tsx'
import { PlaybackSettings, repeatLabel } from '../../components/learning/PlaybackSettings.tsx'
import { LoadError, Loading } from '../../components/ui/Status.tsx'
import { cx } from '../../components/ui/cx.ts'
import { audio } from '../../core/audio/browser.ts'
import { toTracks } from '../../core/content/tracks.ts'
import { progress } from '../../core/progress/store.ts'
import { settingsStore } from '../../core/storage/settings.ts'
import { usePlayback, useProgress, useSettings } from '../../hooks/stores.ts'
import { useCatalog, useLanguage, useModule } from '../../hooks/useLanguage.ts'

function Chips({ label, items }: { label: string; items: { key: string; label: React.ReactNode; to: string; current: boolean; lang?: string }[] }) {
  return <nav aria-label={label} className="no-scrollbar -mx-5 flex gap-1.5 overflow-x-auto px-5 lg:-mx-10 lg:px-10">
    {items.map((item) => <Link key={item.key} to={item.to} replace aria-current={item.current ? 'page' : undefined} data-lang={item.lang}
      className={cx('inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors',
        item.current ? 'bg-ink text-bg' : 'bg-surface text-ink-2 shadow-soft hover:text-ink')}>{item.label}</Link>)}
  </nav>
}

export function ListenPage() {
  const [query] = useSearchParams()
  const catalog = useCatalog()
  const { recent, listening } = useProgress()
  const fallback = listening?.locale ?? recent?.locale ?? catalog.value?.languages[0].locale
  const { locale, config, language } = useLanguage(query.get('locale') ?? fallback)
  const { module, collections } = useModule(config.value, query.get('module') ?? config.value?.modules[0].type)
  const tracks = useMemo(() => collections.value?.flatMap((collection) => toTracks(collection.items)) ?? [], [collections.value])
  const state = usePlayback()
  const settings = useSettings()

  if (catalog.error) return <div className="pt-10"><LoadError retry={catalog.retry} /></div>
  if (!catalog.value || !config.value || !language || !locale || !module) return <div className="pt-10"><Loading /></div>

  const queueId = `${locale}/${module.type}`
  const mine = state.mode === 'queue' && state.queueId === queueId
  const running = mine && state.phase !== 'paused' && state.phase !== 'idle' && state.phase !== 'error'
  const current = mine && state.track ? state.track : tracks[0]
  const start = (index = 0) => {
    audio.playQueue(tracks, settingsStore.get(), queueId, index)
    progress.listened(locale, module.type)
  }
  const toggle = () => mine && state.phase !== 'error' ? audio.toggle() : start()

  return <div data-lang={locale}>
    <PageHeader title="집중 듣기" description="목록을 처음부터 끝까지, 원하는 만큼 반복해서 들어요." />
    <div className="space-y-2.5">
      <Chips label="언어" items={catalog.value.languages.map((entry) => ({
        key: entry.locale, to: `/listen?locale=${entry.locale}`, current: entry.locale === locale, lang: entry.locale, label: entry.name,
      }))} />
      <Chips label="모듈" items={config.value.modules.map((entry) => ({
        key: entry.type, to: `/listen?locale=${locale}&module=${entry.type}`, current: entry.type === module.type, label: entry.title,
      }))} />
    </div>

    <section aria-label="지금 듣는 항목" className="mt-6 rounded-[28px] bg-surface p-6 shadow-soft lg:p-8">
      <div className="flex items-center justify-between text-sm text-ink-3 tabular-nums">
        <span>{language.name} · {module.title}</span>
        <span aria-live="polite">{mine ? `${state.index + 1} / ${state.total}` : `${tracks.length}개`}{mine && settings.repeats !== 1 ? ` · ${state.repetition}/${repeatLabel(settings.repeats).replace('회', '')}회` : ''}</span>
      </div>
      <div className="flex min-h-40 flex-col justify-center py-6 text-center">
        {current ? <>
          <p lang={locale} className="study-text text-[30px] leading-snug font-semibold lg:text-[36px]">{current.text}</p>
          {current.translation && <p className="mt-3 text-[17px] text-ink-2">{current.translation}</p>}
        </> : <p className="text-ink-3">불러오는 중</p>}
      </div>
      {mine && <div className="mb-6 h-1 overflow-hidden rounded-full bg-surface-2" aria-hidden>
        <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${((state.index + 1) / Math.max(1, state.total)) * 100}%` }} />
      </div>}
      <div className="flex items-center justify-center gap-5">
        <button type="button" disabled={!mine} onClick={() => audio.skip(-1)} aria-label="이전 항목" className="grid size-12 place-items-center rounded-full text-ink-2 hover:bg-surface-2 disabled:opacity-30"><SkipBack size={22} /></button>
        <button type="button" onClick={toggle} disabled={!tracks.length} aria-label={running ? '일시정지' : '재생'} data-lang={locale}
          className="grid size-[72px] place-items-center rounded-full bg-accent text-white shadow-soft transition-transform active:scale-95 disabled:opacity-40">
          {running ? <Pause size={28} fill="currentColor" strokeWidth={0} /> : <Play size={28} fill="currentColor" strokeWidth={0} className="translate-x-0.5" />}
        </button>
        <button type="button" disabled={!mine} onClick={() => audio.skip(1)} aria-label="다음 항목" className="grid size-12 place-items-center rounded-full text-ink-2 hover:bg-surface-2 disabled:opacity-30"><SkipForward size={22} /></button>
      </div>
      {mine && <div className="mt-3 text-center"><button type="button" onClick={audio.stop} className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm text-ink-2 hover:bg-surface-2"><Square size={13} fill="currentColor" />그만 듣기</button></div>}
    </section>

    <section aria-labelledby="listen-settings" className="mt-8 rounded-[28px] bg-surface p-6 shadow-soft">
      <h2 id="listen-settings" className="mb-5 text-[17px] font-bold">재생 설정</h2>
      <PlaybackSettings />
    </section>

    <section aria-labelledby="listen-queue" className="mt-8">
      <h2 id="listen-queue" className="mb-3 text-[17px] font-bold">재생 목록</h2>
      {collections.error ? <LoadError retry={collections.retry} /> : !collections.value ? <Loading /> :
        <ol className="divide-y divide-line overflow-hidden rounded-3xl bg-surface shadow-soft">
          {tracks.map((track, index) => {
            const now = mine && state.index === index
            return <li key={track.id} className="flex items-center gap-1 pr-1.5">
              <button type="button" onClick={() => start(index)} className="flex min-h-16 min-w-0 flex-1 items-center gap-4 py-2.5 pl-5 text-left">
                <span className={cx('w-6 shrink-0 text-sm tabular-nums', now ? 'font-bold text-accent' : 'text-ink-3')}>{index + 1}</span>
                <span className="min-w-0">
                  <span lang={locale} className={cx('study-text block truncate text-[17px] font-medium', now && 'text-accent-ink')}>{track.text}</span>
                  <span className="block truncate text-sm text-ink-2">{track.translation}</span>
                </span>
              </button>
              <AudioButton track={track} />
            </li>
          })}
        </ol>}
    </section>
  </div>
}
