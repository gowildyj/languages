import { Check, Eye, Snail, Target, X } from 'lucide-react'
import { useCallback, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { AudioButton, playTrack } from '../../components/learning/AudioButton.tsx'
import { LoadError, Loading, ProgressBar } from '../../components/ui/Status.tsx'
import { cx } from '../../components/ui/cx.ts'
import { audio } from '../../core/audio/browser.ts'
import { loadCollections } from '../../core/content/load.ts'
import { toTrack } from '../../core/content/tracks.ts'
import { buildQuiz } from '../../core/practice/quiz.ts'
import type { Question } from '../../core/practice/quiz.ts'
import { progress } from '../../core/progress/store.ts'
import { settingsStore } from '../../core/storage/settings.ts'
import { useLanguage } from '../../hooks/useLanguage.ts'
import { useResource } from '../../hooks/useResource.ts'
import type { LanguageConfig } from '../../types/content.ts'

const QUIZ_TYPES = ['vocabulary', 'sentences'] as const
const poolLoader = async (config: LanguageConfig) => (await Promise.all(config.modules
  .filter((module) => (QUIZ_TYPES as readonly string[]).includes(module.type))
  .map((module) => loadCollections(module.collections)))).flat().flatMap(({ items }) => items)

type Phase = { name: 'intro' } | { name: 'question'; index: number; choice?: number; checked: boolean; reveal: boolean } | { name: 'done' }

export function QuizPage() {
  const { locale: param } = useParams()
  const navigate = useNavigate()
  const { locale, config, language, invalid } = useLanguage(param)
  const pool = useResource(config.value, useCallback(poolLoader, []))
  const [questions, setQuestions] = useState<Question[]>([])
  const [phase, setPhase] = useState<Phase>({ name: 'intro' })
  const [wrong, setWrong] = useState<string[]>([])
  const home = `/learn/${param}`

  if (invalid) return <Navigate replace to="/languages" />
  const close = <Link to={home} aria-label="퀴즈 끝내기" onClick={() => audio.stop()} className="icon-btn -ml-2"><X size={26} strokeWidth={2.4} /></Link>
  if (pool.error) return <Frame top={close}><LoadError retry={pool.retry} /></Frame>
  if (!pool.value || !language || !locale) return <Frame top={close}><Loading /></Frame>

  const play = (question: Question) => playTrack(toTrack(question.item))
  const begin = () => {
    const next = buildQuiz(pool.value!, 10)
    setQuestions(next)
    setWrong([])
    setPhase({ name: 'question', index: 0, checked: false, reveal: false })
    if (next[0]) play(next[0])
  }

  if (phase.name === 'intro') return <Frame top={close}>
    <div data-module="practice" className="flex flex-1 flex-col items-center justify-center text-center">
      <span className="grid size-24 place-items-center rounded-[28px] border-b-[6px] border-[var(--mod-edge)] bg-mod text-white"><Target size={48} strokeWidth={2.2} /></span>
      <h1 className="mt-6 text-[28px] font-extrabold">듣기 퀴즈</h1>
      <p className="mt-2 text-[17px] text-ink-2">{language.name} 소리를 듣고 알맞은 뜻을 고르세요.<br />단어와 문장에서 10문제가 나와요.</p>
    </div>
    <Footer><button type="button" onClick={begin} className="btn btn-success w-full">시작하기</button></Footer>
  </Frame>

  if (phase.name === 'done') {
    const score = questions.length - wrong.length
    const perfect = wrong.length === 0
    return <Frame top={close}>
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <span className={cx('grid size-24 place-items-center rounded-full text-white', perfect ? 'bg-success' : 'bg-primary')}><Check size={52} strokeWidth={3} /></span>
        <h1 className="mt-6 text-[28px] font-extrabold">{perfect ? '완벽해요!' : '퀴즈 완료!'}</h1>
        <p className="mt-2 text-[17px] text-ink-2">{questions.length}문제 중 <b className="text-ink">{score}문제</b> 정답</p>
        {wrong.length > 0 && <p className="mt-1 text-[15px] text-ink-3">틀린 {wrong.length}개는 복습 목록에 담았어요.</p>}
      </div>
      <Footer>
        <div className="grid gap-3 sm:grid-cols-2">
          {wrong.length > 0 && <button type="button" onClick={() => navigate('/review')} className="btn btn-ghost">복습 목록 보기</button>}
          <button type="button" onClick={begin} className={cx('btn btn-primary', !wrong.length && 'sm:col-span-2')}>한 번 더</button>
        </div>
      </Footer>
    </Frame>
  }

  const question = questions[phase.index]
  const correct = phase.choice === question.answer
  const check = () => {
    if (phase.choice === undefined) return
    if (!correct) { setWrong([...wrong, question.item.id]); progress.mark(question.item.id, 'review') }
    setPhase({ ...phase, checked: true, reveal: true })
  }
  const next = () => {
    const index = phase.index + 1
    if (index >= questions.length) { audio.stop(); return setPhase({ name: 'done' }) }
    setPhase({ name: 'question', index, checked: false, reveal: false })
    play(questions[index])
  }

  return <Frame top={<>{close}<ProgressBar value={(phase.index + (phase.checked ? 1 : 0)) / questions.length} label="퀴즈 진행" tone="bg-success" className="flex-1" /></>}>
    <div className="flex-1">
      <h1 className="text-2xl font-extrabold">무슨 뜻일까요?</h1>
      <div className="mt-6 flex items-center gap-4">
        <AudioButton track={toTrack(question.item)} size="xl" />
        <button type="button" aria-label="느리게 듣기" onClick={() => audio.playItem({ ...toTrack(question.item), id: `${question.item.id}:slow` }, { ...settingsStore.get(), rate: 0.6, repeats: 1 })}
          className="grid size-14 place-items-center rounded-full bg-primary-soft text-primary hover:bg-primary hover:text-white"><Snail size={26} strokeWidth={2.2} /></button>
        <div className="min-w-0 flex-1">
          {phase.reveal ? <p lang={question.item.locale} className="study-text text-xl font-bold">{question.item.text}</p>
            : <button type="button" onClick={() => setPhase({ ...phase, reveal: true })} className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-bold text-ink-3 hover:bg-bg-2"><Eye size={17} />글자 보기</button>}
          {phase.reveal && question.item.pronunciation && <p className="text-sm text-ink-3">{question.item.pronunciation}</p>}
        </div>
      </div>
      <div role="radiogroup" aria-label="보기" className="mt-8 space-y-3">
        {question.options.map((option, index) => {
          const chosen = phase.choice === index
          const right = phase.checked && index === question.answer
          const bad = phase.checked && chosen && !correct
          return <button key={option} type="button" role="radio" aria-checked={chosen} disabled={phase.checked}
            onClick={() => setPhase({ ...phase, choice: index })}
            className={cx('press flex min-h-[60px] w-full items-center gap-3 px-4 text-left text-[17px] font-semibold disabled:active:translate-y-0',
              right ? '!border-success !bg-success-soft text-success' : bad ? '!border-danger !bg-danger-soft text-danger' : chosen ? '!border-primary !bg-primary-soft text-primary' : '')}>
            <span className={cx('grid size-7 shrink-0 place-items-center rounded-lg border-2 text-sm font-extrabold', chosen || right ? 'border-current' : 'border-line text-ink-3')}>{index + 1}</span>
            {option}
          </button>
        })}
      </div>
    </div>
    {phase.checked
      ? <div className={cx('animate-slide-up -mx-4 mt-6 border-t-2 px-4 pt-5', correct ? 'border-success/30 bg-success-soft' : 'border-danger/30 bg-danger-soft')} role="status">
        <div className="mx-auto max-w-xl">
          <p className={cx('text-xl font-extrabold', correct ? 'text-success' : 'text-danger')}>{correct ? '정답이에요!' : '아쉬워요'}</p>
          {!correct && <p className="mt-1 text-[15px] font-semibold text-danger">정답: {question.item.translation}</p>}
          <div className="safe-bottom pt-4 pb-5"><button type="button" autoFocus onClick={next} className={cx('btn w-full', correct ? 'btn-success' : 'btn-danger')}>계속</button></div>
        </div>
      </div>
      : <Footer><button type="button" onClick={check} disabled={phase.choice === undefined} className="btn btn-success w-full">확인</button></Footer>}
  </Frame>
}

function Frame({ top, children }: { top: React.ReactNode; children: React.ReactNode }) {
  return <div className="mx-auto flex min-h-dvh w-full max-w-xl flex-col px-4">
    <header className="safe-top flex h-16 items-center gap-3">{top}</header>
    <main id="content" className="flex flex-1 flex-col pt-4">{children}</main>
  </div>
}

function Footer({ children }: { children: React.ReactNode }) {
  return <div className="safe-bottom -mx-4 mt-6 border-t-2 border-line px-4 pt-4 pb-5">{children}</div>
}
