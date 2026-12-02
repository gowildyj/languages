import { useEffect, useMemo } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { PageHeader } from '../../components/layout/PageHeader.tsx'
import { PlayAllButton } from '../../components/learning/PlayAllButton.tsx'
import { StudyToolbar } from '../../components/learning/StudyToolbar.tsx'
import { LoadError, Loading } from '../../components/ui/Status.tsx'
import { cx } from '../../components/ui/cx.ts'
import { toTracks } from '../../core/content/tracks.ts'
import { progress } from '../../core/progress/store.ts'
import type { View } from '../../core/storage/view.ts'
import { useLanguage, useModule } from '../../hooks/useLanguage.ts'
import type { Collection, Language, ModuleType } from '../../types/content.ts'
import { AlphabetView } from '../alphabet/AlphabetView.tsx'
import { DialogueView } from '../dialogues/DialogueView.tsx'
import { GrammarView } from '../grammar/GrammarView.tsx'
import { SentenceView } from '../sentences/SentenceView.tsx'
import { VocabularyView } from '../vocabulary/VocabularyView.tsx'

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
  const items = useMemo(() => collections.value?.flatMap((collection) => collection.items) ?? [], [collections.value])
  const tracks = useMemo(() => collections.value?.flatMap((collection) => toTracks(collection.items)) ?? [], [collections.value])

  useEffect(() => { if (locale && module) progress.visit(locale, module.type) }, [locale, module])

  if (invalid) return <Navigate replace to="/" />
  if (config.value && !module) return <Navigate replace to={`/learn/${locale}`} />
  if (config.error) return <div className="pt-10"><LoadError retry={config.retry} /></div>
  if (!config.value || !module || !language || !locale) return <div className="pt-10"><Loading /></div>
  const View = views[module.type]

  return <>
    <PageHeader back={{ to: `/learn/${locale}`, label: language.name }} title={module.title} description={module.description} />
    <nav aria-label={`${language.name} 모듈`} className="no-scrollbar -mx-5 -mt-2 mb-3 flex gap-1.5 overflow-x-auto px-5 lg:-mx-10 lg:px-10">
      {config.value.modules.map((entry) => <Link key={entry.type} to={`/learn/${locale}/${entry.type}`} aria-current={entry.type === module.type ? 'page' : undefined}
        className={cx('inline-flex min-h-10 shrink-0 items-center rounded-full px-4 text-sm font-medium transition-colors',
          entry.type === module.type ? 'bg-accent-soft text-accent' : 'text-ink-2 hover:text-ink')}>{entry.title}</Link>)}
    </nav>
    <StudyToolbar toggles={toggles[module.type]}
      playAll={<PlayAllButton tracks={tracks} queueId={`${locale}/${module.type}`} onStart={() => progress.listened(locale, module.type)} />} />
    {collections.error ? <LoadError retry={collections.retry} /> : !collections.value ? <Loading />
      : View ? <View key={module.type} collections={collections.value} language={language} />
        : <p className="text-ink-2">이 모듈은 준비 중입니다. ({items.length}개 항목)</p>}
  </>
}

export function SectionHeading({ title, count, action, id }: { title: string; count?: number; action?: React.ReactNode; id?: string }) {
  return <div className="mt-8 mb-3 flex min-h-11 items-center gap-2 first:mt-0">
    <h2 id={id} className="flex-1 text-[17px] font-bold tracking-tight">{title}{count !== undefined && <span className="ml-2 text-sm font-medium text-ink-3 tabular-nums">{count}</span>}</h2>
    {action}
  </div>
}
