import { Pause, Play, Repeat, SkipBack, SkipForward, Square } from 'lucide-react'
import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PageTitle, TopBar } from '../../components/layout/TopBar.tsx'
import { AudioButton } from '../../components/learning/AudioButton.tsx'
import { PlaybackSettings, repeatLabel } from '../../components/learning/PlaybackSettings.tsx'
import { LanguageFlag } from '../../components/ui/LanguageFlag.tsx'
import { LoadError, Loading } from '../../components/ui/Status.tsx'
import { cx } from '../../components/ui/cx.ts'
import { audio } from '../../core/audio/browser.ts'
import { toTracks } from '../../core/content/tracks.ts'
import { progress } from '../../core/progress/store.ts'
import { settingsStore } from '../../core/storage/settings.ts'
import { usePlayback, usePrefs, useSettings } from '../../hooks/stores.ts'
import { useCatalog, useLanguage, useUnit } from '../../hooks/useLanguage.ts'

function Chip({ to, current, children }: { to: string; current: boolean; children: React.ReactNode }) {
  return <Link to={to} replace aria-current={current ? 'page' : undefined}
    className={cx('inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border-2 px-4 text-[15px] font-bold transition-colors',
      current ? 'border-ink bg-ink text-bg' : 'border-line text-ink-2 hover:bg-bg-2')}>{children}</Link>
}

export function ListenPage() {
  const [query] = useSearchParams()
  const catalog = useCatalog()
  const prefs = usePrefs()
  const { locale, config, language } = useLanguage(query.get('locale') ?? prefs.language ?? catalog.value?.languages[0].locale)
  const moduleType = query.get('module') ?? config.value?.modules.find((entry) => entry.type !== 'alphabet')?.type ?? config.value?.modules[0].type
  const firstUnit = config.value?.modules.find((entry) => entry.type === moduleType)?.units[0].id
  const { module, unit, collection } = useUnit(config.value, moduleType, query.get('unit') ?? firstUnit)
  const tracks = useMemo(() => collection.value ? toTracks(collection.value.items) : [], [collection.value])
  const state = usePlayback()
  const settings = useSettings()

  const top = <TopBar title="집중 듣기" />
  if (catalog.error) return <>{top}<LoadError retry={catalog.retry} /></>
  if (!catalog.value || !config.value || !language || !locale || !module || !unit) return <>{top}<Loading /></>

  const queueId = unit.id
  const mine = state.mode === 'queue' && state.queueId === queueId
  const running = mine && (state.phase === 'playing' || state.phase === 'loading' || state.phase === 'waiting')
  const current = mine && state.track ? state.track : tracks[0]
  const start = (index = 0) => {
    audio.playQueue(tracks, settingsStore.get(), queueId, index)
    progress.listened(locale, module.type)
  }
  const toggle = () => mine && state.phase !== 'error' ? audio.toggle() : start()

  return <div data-module="listening">
    <TopBar title={<span className="lg:hidden">집중 듣기</span>} />
    <div className="hidden lg:block"><PageTitle title="집중 듣기" description="목록 전체를 원하는 속도와 횟수로 반복해서 들어요." /></div>

    <nav aria-label="언어" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-2 lg:-mx-8 lg:px-8">
      {catalog.value.languages.map((entry) => <Chip key={entry.locale} to={`/listen?locale=${entry.locale}`} current={entry.locale === locale}>
        <LanguageFlag language={entry} size="sm" />{entry.name}
      </Chip>)}
    </nav>
    <nav aria-label="모듈" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:-mx-8 lg:px-8">
      {config.value.modules.map((entry) => <Chip key={entry.type} to={`/listen?locale=${locale}&module=${entry.type}`} current={entry.type === module.type}>{entry.title}</Chip>)}
    </nav>
    {module.units.length > 1 && <nav aria-label="단원" className="no-scrollbar -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1 lg:-mx-8 lg:px-8">
      {module.units.map((entry) => <Chip key={entry.id} to={`/listen?locale=${locale}&module=${module.type}&unit=${entry.id}`} current={entry.id === unit.id}>{entry.title}</Chip>)}
    </nav>}

    <section aria-label="지금 듣는 항목" className="mt-4 overflow-hidden rounded-[28px] border-b-[6px] border-[var(--mod-edge)] bg-mod p-6 text-white lg:p-8">
      <div className="flex items-center justify-between text-sm font-bold text-white/80 tabular-nums">
        <span className="truncate">{module.title} · {unit.title}</span>
        <span aria-live="polite">{mine ? `${state.index + 1} / ${state.total}` : `${tracks.length}개`}</span>
      </div>
      <div className="flex min-h-44 flex-col items-center justify-center py-6 text-center">
        {current ? <>
          <p lang={locale} className="study-text text-[30px] leading-snug font-extrabold lg:text-[36px]">{current.text}</p>
          {current.translation && <p className="mt-3 text-[17px] font-medium text-white/85">{current.translation}</p>}
          {mine && settings.repeats !== 1 && <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white/18 px-3 py-1 text-sm font-bold tabular-nums">
            <Repeat size={14} strokeWidth={2.6} />{state.repetition} / {repeatLabel(settings.repeats)}
          </p>}
        </> : <p className="text-white/70">항목이 없어요</p>}
      </div>
      <div className="mb-6 h-2 overflow-hidden rounded-full bg-black/15" aria-hidden>
        <div className="h-full rounded-full bg-white transition-[width] duration-300" style={{ width: mine ? `${((state.index + 1) / Math.max(1, state.total)) * 100}%` : '0%' }} />
      </div>
      <div className="flex items-center justify-center gap-6">
        <button type="button" disabled={!mine} onClick={() => audio.skip(-1)} aria-label="이전 항목" className="grid size-12 place-items-center rounded-full hover:bg-white/15 disabled:opacity-40"><SkipBack size={24} fill="currentColor" /></button>
        <button type="button" onClick={toggle} disabled={!tracks.length} aria-label={running ? '일시정지' : '재생'}
          className="grid size-20 place-items-center rounded-full bg-white text-mod shadow-[0_4px_0_0_rgb(0_0_0/0.18)] transition-transform active:translate-y-1 active:shadow-none disabled:opacity-40">
          {running ? <Pause size={32} fill="currentColor" strokeWidth={0} /> : <Play size={32} fill="currentColor" strokeWidth={0} className="translate-x-0.5" />}
        </button>
        <button type="button" disabled={!mine} onClick={() => audio.skip(1)} aria-label="다음 항목" className="grid size-12 place-items-center rounded-full hover:bg-white/15 disabled:opacity-40"><SkipForward size={24} fill="currentColor" /></button>
      </div>
      <div className="mt-4 flex h-11 justify-center">
        {mine && <button type="button" onClick={audio.stop} className="inline-flex items-center gap-1.5 rounded-full px-4 text-sm font-bold text-white/85 hover:bg-white/15"><Square size={12} fill="currentColor" />그만 듣기</button>}
      </div>
    </section>

    <section aria-labelledby="listen-settings" className="card mt-6 p-5">
      <h2 id="listen-settings" className="mb-5 text-lg font-extrabold">재생 설정</h2>
      <PlaybackSettings />
    </section>

    <section aria-labelledby="listen-queue" className="mt-8">
      <h2 id="listen-queue" className="mb-3 text-lg font-extrabold">재생 목록 <span className="text-[15px] text-ink-3">{tracks.length}</span></h2>
      {collection.error ? <LoadError retry={collection.retry} /> : !collection.value ? <Loading /> :
        <ol className="card divide-y divide-line overflow-hidden">
          {tracks.map((track, index) => {
            const now = mine && state.track?.id === track.id
            return <li key={track.id} className={cx('flex items-center gap-1 pr-2', now && 'bg-mod-soft')}>
              <button type="button" onClick={() => start(index)} className="flex min-h-16 min-w-0 flex-1 items-center gap-3 py-2.5 pl-4 text-left">
                <span className={cx('w-6 shrink-0 text-center text-sm font-bold tabular-nums', now ? 'text-mod' : 'text-ink-3')}>{index + 1}</span>
                <span className="min-w-0">
                  <span lang={locale} className="study-text block truncate text-[17px] font-semibold">{track.text}</span>
                  <span className="block truncate text-sm text-ink-2">{track.translation}</span>
                </span>
              </button>
              <AudioButton track={track} size="sm" />
            </li>
          })}
        </ol>}
    </section>
  </div>
}
