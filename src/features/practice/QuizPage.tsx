import { Check, Eye, Snail, Target } from 'lucide-react'
import { useCallback, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { FocusFooter, FocusFrame } from '../../components/layout/FocusFrame.tsx'
import { AudioButton, playTrack } from '../../components/learning/AudioButton.tsx'
import { Segmented } from '../../components/ui/Segmented.tsx'
import { LoadError, Loading, ProgressBar } from '../../components/ui/Status.tsx'
import { cx } from '../../components/ui/cx.ts'
import { audio } from '../../core/audio/browser.ts'
import { loadModuleItems } from '../../core/content/load.ts'
import { toTrack } from '../../core/content/tracks.ts'
import { QUIZ_MODES, buildQuiz, choosesOriginal, gradeWritten, isAudio, isWritten } from '../../core/practice/quiz.ts'
import type { Question, QuizMode, WrittenResult } from '../../core/practice/quiz.ts'
import { progress } from '../../core/progress/store.ts'
import { settingsStore } from '../../core/storage/settings.ts'
import { useLanguage } from '../../hooks/useLanguage.ts'
import { useResource } from '../../hooks/useResource.ts'
import type { LanguageConfig } from '../../types/content.ts'

type Source = 'vocabulary' | 'sentences'
type Setup = { modes: QuizMode[]; sources: Source[]; count: number }
type Answer = { choice?: number; text: string; result?: WrittenResult | 'correct' | 'wrong'; reveal: boolean }

const poolLoader = (config: LanguageConfig) => loadModuleItems(config, ['vocabulary', 'sentences'])

export function QuizPage() {
  const { locale: param } = useParams()
  const navigate = useNavigate()
  const { config, language, invalid } = useLanguage(param)
  const pool = useResource(config.value, useCallback(poolLoader, []))
  const [setup, setSetup] = useState<Setup>({ modes: ['listen-meaning', 'read-meaning'], sources: ['vocabulary', 'sentences'], count: 10 })
  const [questions, setQuestions] = useState<Question[]>()
  const [index, setIndex] = useState(0)
  const [answer, setAnswer] = useState<Answer>({ text: '', reveal: false })
  const [wrong, setWrong] = useState<string[]>([])
  const close = `/learn/${param}`

  if (invalid) return <Navigate replace to="/languages" />
  if (pool.error) return <FocusFrame close={close}><LoadError retry={pool.retry} /></FocusFrame>
  if (!pool.value || !language) return <FocusFrame close={close}><Loading /></FocusFrame>

  const play = (question: Question) => playTrack(toTrack(question.item))
  const begin = () => {
    const next = buildQuiz(pool.value!.filter((item) => setup.sources.includes(item.type as Source)), setup.modes, setup.count)
    setQuestions(next)
    setIndex(0)
    setWrong([])
    setAnswer({ text: '', reveal: false })
    if (next[0] && isAudio(next[0].mode)) play(next[0])
  }

  if (!questions) {
    const toggleMode = (mode: QuizMode) => setSetup({ ...setup, modes: setup.modes.includes(mode) ? setup.modes.filter((value) => value !== mode) : [...setup.modes, mode] })
    const toggleSource = (source: Source) => setSetup({ ...setup, sources: setup.sources.includes(source) ? setup.sources.filter((value) => value !== source) : [...setup.sources, source] })
    const ready = setup.modes.length > 0 && setup.sources.length > 0
    return <FocusFrame close={close}>
      <div data-module="practice" className="flex-1 space-y-7 pt-2">
        <div className="flex items-center gap-4">
          <span className="grid size-14 place-items-center rounded-[18px] border-b-4 border-[var(--mod-edge)] bg-mod text-white"><Target size={28} strokeWidth={2.3} /></span>
          <div><p className="text-sm font-bold text-mod">{language.name}</p><h1 className="text-[26px] font-extrabold">퀴즈</h1></div>
        </div>
        <section className="space-y-2.5">
          <h2 className="text-[15px] font-bold">문제 유형 <span className="font-medium text-ink-3">여러 개 선택 가능</span></h2>
          <div className="grid gap-2">
            {QUIZ_MODES.map(({ mode, label, kind }) => {
              const on = setup.modes.includes(mode)
              return <button key={mode} type="button" aria-pressed={on} onClick={() => toggleMode(mode)}
                className={cx('press flex min-h-14 items-center gap-3 px-4 text-left', on && '!border-primary !bg-primary-soft')}>
                <span className={cx('grid size-6 shrink-0 place-items-center rounded-md border-2', on ? 'border-primary bg-primary text-white' : 'border-edge')}>{on && <Check size={15} strokeWidth={3.5} />}</span>
                <span className="flex-1 text-[16px] font-bold">{label}</span>
                <span className="text-xs font-bold text-ink-3">{kind}</span>
              </button>
            })}
          </div>
        </section>
        <section className="space-y-2.5">
          <h2 className="text-[15px] font-bold">출제 범위</h2>
          <div className="flex gap-2">
            {(['vocabulary', 'sentences'] as const).map((source) => <button key={source} type="button" aria-pressed={setup.sources.includes(source)} onClick={() => toggleSource(source)}
              className={cx('min-h-11 flex-1 rounded-2xl border-2 text-[15px] font-bold', setup.sources.includes(source) ? 'border-primary bg-primary-soft text-primary' : 'border-line text-ink-2')}>
              {source === 'vocabulary' ? '단어' : '문장'}</button>)}
          </div>
        </section>
        <section className="space-y-2.5">
          <h2 className="text-[15px] font-bold">문제 수</h2>
          <Segmented label="문제 수" value={setup.count} onChange={(count) => setSetup({ ...setup, count })} options={[{ value: 10, label: '10문제' }, { value: 20, label: '20문제' }]} />
        </section>
      </div>
      <FocusFooter><button type="button" disabled={!ready} onClick={begin} className="btn btn-success w-full">시작하기</button></FocusFooter>
    </FocusFrame>
  }

  if (!questions.length) return <FocusFrame close={close}>
    <p className="py-16 text-center text-ink-2">문제를 만들 항목이 부족해요. 출제 범위를 넓혀 주세요.</p>
    <FocusFooter><button type="button" onClick={() => setQuestions(undefined)} className="btn btn-ghost w-full">설정으로</button></FocusFooter>
  </FocusFrame>

  if (index >= questions.length) {
    const score = questions.length - wrong.length
    return <FocusFrame close={close}>
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <span className={cx('grid size-24 place-items-center rounded-full text-white', wrong.length ? 'bg-primary' : 'bg-success')}><Check size={52} strokeWidth={3} /></span>
        <h1 className="mt-6 text-[28px] font-extrabold">{wrong.length ? '퀴즈 완료!' : '완벽해요!'}</h1>
        <p className="mt-2 text-[17px] text-ink-2">{questions.length}문제 중 <b className="text-ink">{score}문제</b> 정답</p>
        {wrong.length > 0 && <p className="mt-1 text-[15px] text-ink-3">틀린 {wrong.length}개는 ‘모르는 항목’으로 표시했어요.</p>}
      </div>
      <FocusFooter>
        <div className="grid gap-3 sm:grid-cols-2">
          {wrong.length > 0 && <button type="button" onClick={() => navigate('/review')} className="btn btn-ghost">복습 목록 보기</button>}
          <button type="button" onClick={begin} className={cx('btn btn-primary', !wrong.length && 'sm:col-span-2')}>한 번 더</button>
          <button type="button" onClick={() => setQuestions(undefined)} className="btn btn-ghost sm:col-span-2">유형 바꾸기</button>
        </div>
      </FocusFooter>
    </FocusFrame>
  }

  const question = questions[index]
  const { item, mode } = question
  const written = isWritten(mode)
  const checked = answer.result !== undefined
  const correct = answer.result === 'correct' || answer.result === 'accents'
  const canCheck = written ? answer.text.trim().length > 0 : answer.choice !== undefined
  const check = () => {
    if (!canCheck) return
    const result = written ? gradeWritten(item, answer.text) : answer.choice === question.answer ? 'correct' : 'wrong'
    if (result === 'wrong') { setWrong([...wrong, item.id]); progress.mark(item.id, 'review') }
    setAnswer({ ...answer, result, reveal: true })
    if (!isAudio(mode)) play(question)
  }
  const next = () => {
    const following = questions[index + 1]
    setIndex(index + 1)
    setAnswer({ text: '', reveal: false })
    if (following && isAudio(following.mode)) play(following)
    else audio.stop()
  }
  const title = { 'listen-meaning': '무슨 뜻일까요?', 'read-meaning': '무슨 뜻일까요?', 'meaning-pick': '알맞은 표현을 고르세요', 'meaning-write': `${language.name}로 써 보세요`, dictation: '들은 대로 써 보세요' }[mode]

  return <FocusFrame close={close} top={<ProgressBar value={(index + (checked ? 1 : 0)) / questions.length} label="퀴즈 진행" tone="bg-success" className="flex-1" />}>
    <div className="flex-1 pt-2">
      <p className="text-sm font-bold text-ink-3">{QUIZ_MODES.find((entry) => entry.mode === mode)?.label}</p>
      <h1 className="mt-0.5 text-2xl font-extrabold">{title}</h1>

      <div className="mt-6 min-h-[88px]">
        {isAudio(mode) ? <div className="flex items-center gap-4">
          <AudioButton track={toTrack(item)} size="xl" />
          <button type="button" aria-label="느리게 듣기" onClick={() => audio.playItem({ ...toTrack(item), id: `${item.id}:slow` }, { ...settingsStore.get(), rate: 0.6, repeats: 1 })}
            className="grid size-14 place-items-center rounded-full bg-primary-soft text-primary hover:bg-primary hover:text-white"><Snail size={26} strokeWidth={2.2} /></button>
          {mode === 'listen-meaning' && !answer.reveal && <button type="button" onClick={() => setAnswer({ ...answer, reveal: true })} className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-bold text-ink-3 hover:bg-bg-2"><Eye size={17} />글자 보기</button>}
          {mode === 'listen-meaning' && answer.reveal && <p lang={item.locale} className="study-text min-w-0 flex-1 text-xl font-bold">{item.text}</p>}
        </div>
          : mode === 'read-meaning' ? <button type="button" onClick={() => play(question)} lang={item.locale} className="study-text text-left text-[28px] leading-snug font-extrabold">{item.text}</button>
            : <p className="text-[26px] leading-snug font-extrabold">{item.translation}</p>}
      </div>

      {written ? <div className="mt-6">
        <textarea value={answer.text} onChange={(event) => setAnswer({ ...answer, text: event.target.value })} disabled={checked}
          lang={item.locale} rows={2} autoCapitalize="off" autoCorrect="off" spellCheck={false} placeholder="여기에 입력"
          onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); if (checked) next(); else check() } }}
          className="study-text w-full resize-none rounded-[20px] border-2 border-line bg-bg-2 px-4 py-3 text-[19px] font-semibold outline-none focus:border-primary focus:bg-surface disabled:opacity-80" />
        {item.locale.startsWith('zh') && <p className="mt-2 text-sm text-ink-3">한자 또는 병음(성조 생략 가능)으로 입력하세요.</p>}
      </div>
        : <div role="radiogroup" aria-label="보기" className="mt-6 space-y-3">
          {question.options.map((option, optionIndex) => {
            const chosen = answer.choice === optionIndex
            const right = checked && optionIndex === question.answer
            const bad = checked && chosen && !correct
            return <button key={option} type="button" role="radio" aria-checked={chosen} disabled={checked}
              onClick={() => { setAnswer({ ...answer, choice: optionIndex }); if (choosesOriginal(mode)) { const match = pool.value!.find((entry) => entry.text === option && entry.locale === item.locale); if (match) play({ ...question, item: match }) } }}
              className={cx('press flex min-h-[60px] w-full items-center gap-3 px-4 text-left text-[17px] font-semibold',
                right ? '!border-success !bg-success-soft text-success' : bad ? '!border-danger !bg-danger-soft text-danger' : chosen ? '!border-primary !bg-primary-soft text-primary' : '')}>
              <span className={cx('grid size-7 shrink-0 place-items-center rounded-lg border-2 text-sm font-extrabold', chosen || right ? 'border-current' : 'border-line text-ink-3')}>{optionIndex + 1}</span>
              <span lang={choosesOriginal(mode) ? item.locale : 'ko'} className={choosesOriginal(mode) ? 'study-text' : undefined}>{option}</span>
            </button>
          })}
        </div>}
    </div>

    {checked ? <div className={cx('animate-slide-up -mx-4 mt-6 border-t-2 px-4 pt-5', correct ? 'border-success/30 bg-success-soft' : 'border-danger/30 bg-danger-soft')} role="status">
      <div className="mx-auto max-w-xl">
        <p className={cx('text-xl font-extrabold', correct ? 'text-success' : 'text-danger')}>{answer.result === 'accents' ? '정답! 철자 부호를 확인하세요' : correct ? '정답이에요!' : '아쉬워요'}</p>
        <p lang={item.locale} className="study-text mt-1 text-[17px] font-bold">{item.text}</p>
        {item.pronunciation && <p className="text-sm text-ink-2">{item.pronunciation}</p>}
        <p className="text-[15px] font-semibold text-ink-2">{item.translation}</p>
        <div className="safe-bottom pt-4 pb-4"><button type="button" autoFocus onClick={next} className={cx('btn w-full', correct ? 'btn-success' : 'btn-danger')}>계속</button></div>
      </div>
    </div>
      : <FocusFooter><button type="button" onClick={check} disabled={!canCheck} className="btn btn-success w-full">확인</button></FocusFooter>}
  </FocusFrame>
}
