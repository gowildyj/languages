import { useEffect, useState } from 'react'
import { AudioLines, BookOpen, ChevronRight, Headphones, Languages, LibraryBig, MessageCircle, MessagesSquare, RotateCcw } from 'lucide-react'
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom'
import { Layout } from './components/layout/Layout.tsx'
import { Player } from './components/learning/AudioControls.tsx'
import { Lesson } from './components/learning/Lesson.tsx'
import type { LessonProps } from './components/learning/Lesson.tsx'
import { Home } from './features/home/Home.tsx'
import { audio } from './core/audio/browser.ts'
import { asset, loadAudioManifest, loadCatalog, loadCollection, loadLanguage } from './core/content/load.ts'
import { loadSettings, readLearning, saveSettings, writeLearning } from './core/storage/preferences.ts'
import type { Recent } from './core/storage/preferences.ts'
import type { Catalog, Collection, LanguageConfig, Locale } from './types/content.ts'

type Language = Catalog['languages'][number]
const icons = { alphabet: Languages, vocabulary: BookOpen, sentences: MessageCircle, dialogues: MessagesSquare, grammar: LibraryBig, readings: BookOpen }
const blurbs = {
  alphabet: '글자 모양과 발음 익히기', vocabulary: '그림과 함께 기초 단어 익히기', sentences: '일상에서 바로 쓰는 표현 듣기',
  dialogues: '짧은 대화를 화자별로 듣기', grammar: '예문으로 문장 구조 살펴보기', readings: '짧은 글을 읽고 듣기',
}

function Loading({ error, retry }: { error?: boolean; retry?: () => void }) {
  return error ? <div className="empty" role="alert">학습 자료를 불러오지 못했습니다. <button className="pill" onClick={retry}><RotateCcw size={16} /> 다시 시도</button></div>
    : <p className="empty" role="status">학습 자료를 불러오는 중입니다.</p>
}

function useResource<T>(key: string | undefined, loader: (key: string) => Promise<T>) {
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState<{ key: string; revision: number; value?: T; error?: boolean }>()
  useEffect(() => {
    if (!key) return
    let alive = true
    void loader(key).then(
      (value) => { if (alive) setResult({ key, revision, value }) },
      () => { if (alive) setResult({ key, revision, error: true }) },
    )
    return () => { alive = false }
  }, [key, loader, revision])
  const current = result?.key === key && result?.revision === revision ? result : undefined
  return { value: current?.value, error: current?.error, retry: () => setRevision((value) => value + 1) }
}

const configFor = (key: string) => loadLanguage(key as Locale)
async function collectFavorites(key: string): Promise<Collection> {
  const wanted = new Set(key.split(','))
  const catalog = await loadCatalog()
  const configs = await Promise.all(catalog.languages.filter((language) => [...wanted].some((id) => id.startsWith(`${language.locale.split('-')[0]}-`)))
    .map(({ locale }) => loadLanguage(locale)))
  const lessons = await Promise.all(configs.flatMap((config) => config.modules.map(({ path }) => loadCollection(path))))
  return { id: 'favorites', schemaVersion: 1, title: '즐겨찾기', items: lessons.flatMap(({ items }) => items.filter(({ id }) => wanted.has(id))) }
}

function Learn({ language, config, current, content, props, recent }: {
  language: Language; config: LanguageConfig; current?: LanguageConfig['modules'][number]; content: ReturnType<typeof useResource<Collection>>;
  props: LessonProps; recent?: Recent
}) {
  const base = `/learn/${language.locale}`
  const resume = config.modules.find((module) => recent?.locale === language.locale && recent.lesson === module.type) ?? config.modules[0]
  return <>
    <header className="topline breadcrumbs"><Link to="/">홈</Link><ChevronRight size={15} /><Link to={base}>{language.name}</Link>{current && <><ChevronRight size={15} /><span>{current.title}</span></>}</header>
    <section className={`language-header ${language.locale}`}>
      <span className="language-glyph" lang={language.locale}>{language.mark}</span>
      <div><p lang={language.locale}>{language.nativeName}</p><h1>{language.name}</h1></div>
      {!current && <Link className="primary" to={`${base}/${resume.type}`}><BookOpen size={18} />{recent?.locale === language.locale ? '이어서 학습' : '학습 시작'}</Link>}
    </section>
    {current ? <>
      <nav className="module-tabs" aria-label="학습 단원">{config.modules.map((module) =>
        <Link to={`${base}/${module.type}`} key={module.type} aria-current={current.type === module.type ? 'page' : undefined}>{module.title}</Link>)}</nav>
      {content.value ? <Lesson key={content.value.id} collection={content.value} module={current.type} {...props} /> : <Loading {...content} />}
    </> : <section className="home-section">
      <h2>학습 단원</h2>
      <div className="unit-grid">{config.modules.map(({ type, title }) => {
        const Icon = icons[type]
        return <Link className="recent-card" key={type} to={`${base}/${type}`}>
          <span className="recent-icon"><Icon size={22} /></span>
          <span><strong>{title}</strong><small>{blurbs[type]}</small></span>
          <ChevronRight size={18} />
        </Link>
      })}</div>
    </section>}
  </>
}

export default function App() {
  const { pathname } = useLocation()
  const [query, setQuery] = useSearchParams()
  const [settings, setSettings] = useState(loadSettings)
  const [recent, setRecent] = useState<Recent>()
  const [listening, setListening] = useState<Recent>()
  const [favorites, setFavorites] = useState<string[]>([])
  const [marks, setMarks] = useState<Record<string, string>>({})
  const [historyReady, setHistoryReady] = useState(false)
  const catalog = useResource('catalog', loadCatalog)
  const audioManifest = useResource('audio', loadAudioManifest)
  const [page, languageParam, moduleParam, ...rest] = pathname.split('/').filter(Boolean)
  const isListening = page === 'listen'
  const isReview = page === 'review'
  const language = catalog.value?.languages.find(({ locale }) => locale === (isListening ? query.get('locale') ?? recent?.locale : languageParam))
    ?? (isListening ? catalog.value?.languages[0] : undefined)
  const config = useResource(language?.locale, configFor)
  const selected = config.value?.modules.find(({ type }) => type === (isListening ? query.get('module') ?? 'sentences' : moduleParam))
    ?? (isListening ? config.value?.modules[0] : undefined)
  const content = useResource(selected?.path, loadCollection)
  const [reviewSelection, setReviewSelection] = useState<string>()
  const review = useResource(isReview && historyReady ? reviewSelection ?? (favorites.join(',') || undefined) : undefined, collectFavorites)

  useEffect(() => {
    let active = true
    void Promise.all([
      readLearning<Recent | undefined>('recent', undefined),
      readLearning<Recent | undefined>('listening', undefined),
      readLearning<string[]>('favorites', []),
      readLearning<Record<string, string>>('marks', {}),
    ]).then(([recent, listening, favorites, marks]) => {
      if (!active) return
      if (recent) setRecent((current) => current ?? recent)
      if (listening) setListening((current) => current ?? listening)
      setFavorites(favorites)
      setMarks(marks)
      setHistoryReady(true)
    })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (language && audio.snapshot().track && audio.snapshot().track?.locale !== language.locale) audio.stop()
  }, [language])

  const activeContent = content.value?.id
  const languageLocale = language?.locale
  const moduleType = selected?.type
  useEffect(() => {
    if (page !== 'learn' || !activeContent || !languageLocale || !moduleType) return
    const next = { locale: languageLocale, lesson: moduleType, at: Date.now() }
    setRecent(next)
    void writeLearning('recent', next)
  }, [activeContent, languageLocale, moduleType, page])

  useEffect(() => {
    if (!isReview) setReviewSelection(undefined)
  }, [isReview])

  useEffect(() => {
    if (!languageLocale || !moduleType || !content.value) return
    let lastTrack: string | undefined
    const lessonIds = new Set(content.value.items.map(({ id }) => id))
    return audio.subscribe(() => {
      const { phase, track } = audio.snapshot()
      if (phase !== 'playing' || !track || track.id === lastTrack || !lessonIds.has(track.id)) return
      lastTrack = track.id
      const next = { locale: languageLocale, lesson: moduleType, at: Date.now() }
      setListening(next)
      void writeLearning('listening', next)
    })
  }, [content.value, languageLocale, moduleType])

  const props: LessonProps = {
    settings, favorites, marks,
    changeSettings: (next) => { setSettings(next); saveSettings(next) },
    trackFor: (item) => {
      const manifestEntry = audioManifest.value?.[item.audioRef]
      const path = manifestEntry?.path ?? (audioManifest.value === undefined ? `media/audio/${item.locale}/${item.audioRef}.mp3` : undefined)
      return { id: item.id, locale: item.locale, text: item.text, speechText: item.speechText, url: path ? asset(path) : undefined, speaker: item.speaker }
    },
    toggleFavorite: (id) => {
      if (!historyReady) return
      if (isReview) setReviewSelection(reviewSelection ?? favorites.join(','))
      const next = favorites.includes(id) ? favorites.filter((favorite) => favorite !== id) : [...favorites, id]
      setFavorites(next)
      void writeLearning('favorites', next)
    },
    markItem: (id, value) => {
      if (!historyReady) return
      const next = { ...marks, [id]: value }
      setMarks(next)
      void writeLearning('marks', next)
    },
  }

  let view
  if (!catalog.value) view = <Loading {...catalog} />
  else if (!page) view = <Home catalog={catalog.value} recent={recent} listening={listening} />
  else if (page === 'learn' && language && !rest.length) {
    view = !config.value ? <Loading {...config} /> : moduleParam && !selected ? <Navigate replace to={`/learn/${language.locale}`} /> :
      <Learn language={language} config={config.value} current={selected} content={content} props={props} recent={recent} />
  } else if (isListening && language) {
    view = <>
      <header className="topline"><span><Headphones size={18} /> 듣기</span></header>
      <section className="language-header listen-header"><span className="language-glyph"><AudioLines size={32} /></span><div><h1>집중 듣기</h1><p>목록을 한 번에 듣고, 내 속도로 반복하세요.</p></div></section>
      <div className="listening-selects">
        <label>학습 언어<select value={language.locale} onChange={(event) => setQuery({ locale: event.target.value })}>
          {catalog.value.languages.map(({ locale, name }) => <option key={locale} value={locale}>{name}</option>)}
        </select></label>
        {config.value && <label>학습 단원<select value={selected?.type} onChange={(event) => setQuery({ locale: language.locale, module: event.target.value })}>
          {config.value.modules.map(({ type, title }) => <option key={type} value={type}>{title}</option>)}
        </select></label>}
      </div>
      {content.value ? <Lesson key={content.value.id} collection={content.value} module={selected?.type} {...props} focused /> : <Loading {...(config.value ? content : config)} />}
    </>
  } else if (isReview) {
    const favoriteItems = review.value?.items.filter(({ id }) => favorites.includes(id)) ?? []
    view = <>
      <header className="topline">복습</header>
      <div className="simple-heading"><h1>복습</h1><p>저장한 단어와 문장을 다시 들어보세요.</p></div>
      {!historyReady || favorites.length && !review.value ? <Loading {...review} /> : favoriteItems.length && review.value
        ? <Lesson key={review.value.id} collection={{ ...review.value, items: favoriteItems }} {...props} />
        : <p className="empty">아직 즐겨찾기가 없습니다. 학습 화면에서 북마크를 눌러 항목을 저장하세요.</p>}
    </>
  } else view = <Navigate replace to="/" />

  return <Layout catalog={catalog.value} locale={language?.locale ?? recent?.locale}>
    {view}<Player detailed={isListening} />
  </Layout>
}
