import { useCallback, useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PageTitle, TopBar } from '../../components/layout/TopBar.tsx'
import { AudioButton } from '../../components/learning/AudioButton.tsx'
import { PlaybackSettings } from '../../components/learning/PlaybackSettings.tsx'
import { PlayerCard, playerRepeat } from '../../components/learning/PlayerCard.tsx'
import { LoadError, Loading } from '../../components/ui/Status.tsx'
import { cx } from '../../components/ui/cx.ts'
import { audio } from '../../core/audio/browser.ts'
import { loadUnits } from '../../core/content/load.ts'
import { toTracks } from '../../core/content/tracks.ts'
import { progress } from '../../core/progress/store.ts'
import { settingsStore } from '../../core/storage/settings.ts'
import { usePlayback, usePrefs, useSettings } from '../../hooks/stores.ts'
import { useCatalog, useLanguage } from '../../hooks/useLanguage.ts'
import { useResource } from '../../hooks/useResource.ts'
import { unitLabel } from '../module/meta.ts'

function Chip({ to, current, children }: { to: string; current: boolean; children: React.ReactNode }) {
  return <Link to={to} replace aria-current={current ? 'page' : undefined}
    className={cx('inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border-2 px-4 text-[15px] font-bold transition-colors',
      current ? 'border-ink bg-ink text-bg' : 'border-line text-ink-2 hover:bg-bg-2')}>{children}</Link>
}

export function ListenPage() {
  const [query] = useSearchParams()
  const catalog = useCatalog()
  const prefs = usePrefs()
  // Only the language being studied (chosen on the home screen) — no language switcher here.
  const { locale, config, language } = useLanguage(query.get('locale') ?? prefs.language ?? catalog.value?.languages[0].locale)
  // Default to sentences, then words — the most useful lists to listen to on repeat.
  const preferredModule = ['sentences', 'vocabulary', 'dialogues'].find((type) => config.value?.modules.some((entry) => entry.type === type))
  const moduleType = query.get('module') ?? preferredModule ?? config.value?.modules[0].type
  const module = config.value?.modules.find((entry) => entry.type === moduleType)
  // 'all' (default) plays every unit of the module in order; otherwise a single unit.
  const unitParam = query.get('unit') ?? 'all'
  const unit = unitParam === 'all' ? undefined : module?.units.find((entry) => entry.id === unitParam)
  const paths = module ? (unit ? [unit.path] : module.units.map((entry) => entry.path)) : undefined
  const collection = useResource(paths?.join('|'), useCallback((key: string) => loadUnits(key.split('|')), []))
  const tracks = useMemo(() => collection.value ? collection.value.flatMap((entry) => toTracks(entry.items)) : [], [collection.value])
  const state = usePlayback()
  const settings = useSettings()

  const top = <TopBar title="집중 듣기" />
  if (catalog.error) return <>{top}<LoadError retry={catalog.retry} /></>
  if (!catalog.value || !config.value || !language || !locale || !module) return <>{top}<Loading /></>

  const queueId = unit ? unit.id : `${locale}/${module.type}/all`
  const mine = state.mode === 'queue' && state.queueId === queueId
  const running = mine && (state.phase === 'playing' || state.phase === 'loading' || state.phase === 'waiting')
  const current = mine && state.part === 'example' && state.spoken ? state.spoken : mine && state.track ? state.track : tracks[0]
  const start = (index = 0) => {
    // Focused listening follows the shuffle setting for every module, dialogues included;
    // only the dialogue page's "대화 듣기" keeps a conversation in order.
    audio.playQueue(tracks, settingsStore.get(), queueId, index)
    progress.listened(locale, module.type)
  }
  const toggle = () => mine && state.phase !== 'error' ? audio.toggle() : start()

  return <div data-module="listening">
    <TopBar title={<span className="lg:hidden">집중 듣기</span>} />
    <div className="hidden lg:block"><PageTitle title="집중 듣기" description="목록 전체를 원하는 속도와 횟수로 반복해서 들어요." /></div>

    <nav aria-label="모듈" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:-mx-8 lg:px-8">
      {config.value.modules.map((entry) => <Chip key={entry.type} to={`/listen?locale=${locale}&module=${entry.type}`} current={entry.type === module.type}>{entry.title}</Chip>)}
    </nav>
    {module.units.length > 1 && <nav aria-label="단원" className="no-scrollbar -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1 lg:-mx-8 lg:px-8">
      <Chip to={`/listen?locale=${locale}&module=${module.type}`} current={!unit}>{module.title} 전체</Chip>
      {module.units.map((entry) => <Chip key={entry.id} to={`/listen?locale=${locale}&module=${module.type}&unit=${entry.id}`} current={entry.id === unit?.id}>{unitLabel(entry)}</Chip>)}
    </nav>}

    <div className="mt-4">
      <PlayerCard label={`${module.title} · ${unit ? unitLabel(unit) : '전체'}`} counter={mine ? `${state.index + 1} / ${state.total}` : `${tracks.length}개`}
        text={current?.text} translation={current?.translation} locale={locale} running={running} active={mine} example={mine && state.part === 'example'}
        repeat={mine ? playerRepeat(state.repetition, settings.repeats) : undefined} speakingMeaning={mine && state.part.startsWith('meaning')}
        onToggle={toggle} onPrev={() => audio.skip(-1)} onNext={() => audio.skip(1)} onStop={audio.stop} />
    </div>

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
              <button type="button" onClick={() => mine ? audio.jump(audio.queue().indexOf(audio.queue().find((entry) => entry.id === track.id)!)) : start(index)} className="flex min-h-16 min-w-0 flex-1 items-center gap-3 py-2.5 pl-4 text-left">
                <span className={cx('w-6 shrink-0 text-center text-sm font-bold tabular-nums', now ? 'text-mod-ink' : 'text-ink-3')}>{index + 1}</span>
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
