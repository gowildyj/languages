import { useEffect, useMemo } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { TopBar } from '../../components/layout/TopBar.tsx'
import { PlayAllButton } from '../../components/learning/PlayAllButton.tsx'
import { StudyToolbar } from '../../components/learning/StudyToolbar.tsx'
import { LoadError, Loading, ProgressBar } from '../../components/ui/Status.tsx'
import { toTracks } from '../../core/content/tracks.ts'
import { progress } from '../../core/progress/store.ts'
import type { View } from '../../core/storage/view.ts'
import { useProgress } from '../../hooks/stores.ts'
import { useLanguage, useModule } from '../../hooks/useLanguage.ts'
import type { Collection, Language, ModuleType } from '../../types/content.ts'
import { AlphabetView } from '../alphabet/AlphabetView.tsx'
import { DialogueView } from '../dialogues/DialogueView.tsx'
import { GrammarView } from '../grammar/GrammarView.tsx'
import { SentenceView } from '../sentences/SentenceView.tsx'
import { VocabularyView } from '../vocabulary/VocabularyView.tsx'
import { MODULE_ICONS } from './meta.ts'

export type ModuleViewProps = { collections: Collection[]; language: Language }

const views: Partial<Record<ModuleType, (props: ModuleViewProps) => React.ReactNode>> = {
  sentences: SentenceView, vocabulary: VocabularyView, alphabet: AlphabetView, dialogues: DialogueView, grammar: GrammarView,
}
const toggles: Partial<Record<ModuleType, (keyof View)[]>> = {
  sentences: ['original', 'translation'], vocabulary: ['cards', 'translation'], alphabet: [], dialogues: ['original', 'translation'], grammar: ['translation'],
}

export function ModulePage() {
  const { locale: param, module: type } = useParams()
  const { locale, config, language, invalid } = useLanguage(param)
  const { module, collections } = useModule(config.value, type)
  const { heard } = useProgress()
  const items = useMemo(() => collections.value?.flatMap((collection) => collection.items) ?? [], [collections.value])
  const tracks = useMemo(() => collections.value?.flatMap((collection) => toTracks(collection.items)) ?? [], [collections.value])

  useEffect(() => { if (locale && module) progress.visit(locale, module.type) }, [locale, module])

  if (invalid) return <Navigate replace to="/languages" />
  if (config.value && !module) return <Navigate replace to={`/learn/${locale}`} />
  const top = <TopBar back={`/learn/${param}`} title={language?.name} />
  if (config.error) return <>{top}<LoadError retry={config.retry} /></>
  if (!config.value || !module || !language || !locale) return <>{top}<Loading /></>
  const View = views[module.type]
  const Icon = MODULE_ICONS[module.type]
  const heardCount = items.filter((item) => heard.includes(item.id)).length

  return <div data-module={module.type}>
    {top}
    <header className="flex items-start gap-4 pt-1 pb-5">
      <span className="grid size-14 shrink-0 place-items-center rounded-[18px] border-b-4 border-[var(--mod-edge)] bg-mod text-white"><Icon size={28} strokeWidth={2.3} /></span>
      <div className="min-w-0 flex-1">
        <h1 className="text-[26px] leading-tight font-extrabold tracking-tight">{module.title}</h1>
        <p className="mt-0.5 text-[15px] text-ink-2">{module.description}</p>
        {items.length > 0 && <div className="mt-3 flex items-center gap-3">
          <ProgressBar value={heardCount / items.length} label="들은 항목 비율" tone="bg-mod" className="h-2.5 flex-1" />
          <span className="text-sm font-bold text-ink-2 tabular-nums">{heardCount}/{items.length}</span>
        </div>}
      </div>
    </header>
    <StudyToolbar toggles={toggles[module.type]}
      playAll={<PlayAllButton tracks={tracks} queueId={`${locale}/${module.type}`} onStart={() => progress.listened(locale, module.type)} />} />
    {collections.error ? <LoadError retry={collections.retry} /> : !collections.value ? <Loading />
      : View ? <View key={module.type} collections={collections.value} language={language} />
        : <p className="text-ink-2">이 모듈은 준비 중입니다.</p>}
  </div>
}

export function SectionHeading({ title, count, action, id }: { title: string; count?: number; action?: React.ReactNode; id?: string }) {
  return <div className="mt-8 mb-3 flex min-h-11 items-center gap-2 first:mt-2">
    <h2 id={id} className="flex-1 text-lg font-extrabold">{title}{count !== undefined && <span className="ml-2 text-[15px] font-bold text-ink-3 tabular-nums">{count}</span>}</h2>
    {action}
  </div>
}
