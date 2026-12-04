import { Check, Eye, Snail, Volume2 } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { FocusFooter, FocusFrame } from '../../components/layout/FocusFrame.tsx'
import { AudioButton, playTrack, useTrackState } from '../../components/learning/AudioButton.tsx'
import { LoadError, Loading, ProgressBar } from '../../components/ui/Status.tsx'
import { cx } from '../../components/ui/cx.ts'
import { audio } from '../../core/audio/browser.ts'
import { loadUnits } from '../../core/content/load.ts'
import { toTrack } from '../../core/content/tracks.ts'
import { buildQuiz, choosesOriginal, isCorrectWritten, isWritten, modeLabel, promptIsAudio, resolveModes, shouldAutoGradeWritten } from '../../core/practice/quiz.ts'
import type { Question } from '../../core/practice/quiz.ts'
import { loadQuizSetup } from '../../core/practice/prefs.ts'
import { progress } from '../../core/progress/store.ts'
import { settingsStore } from '../../core/storage/settings.ts'
import { useProgress, useView } from '../../hooks/stores.ts'
import { useLanguage } from '../../hooks/useLanguage.ts'
import { isReviewKind, reviewIds, useReviewItems } from '../../hooks/useReview.ts'
import type { ReviewKind } from '../../hooks/useReview.ts'
import { useResource } from '../../hooks/useResource.ts'
import type { LessonItem } from '../../types/content.ts'

type Answer = { choice?: number; text: string; result?: 'correct' | 'wrong'; reveal: boolean }
const playSlow = (item: LessonItem) => audio.playItem({ ...toTrack(item), id: `${item.id}:slow` }, { ...settingsStore.get(), rate: 0.6, repeats: 1 })

function AudioOption({ item, index, state, disabled, onChoose }: { item: LessonItem; index: number; state: 'idle' | 'chosen' | 'right' | 'wrong'; disabled: boolean; onChoose: () => void }) {
  const track = { ...toTrack(item), id: `${item.id}:option` }
  const playing = useTrackState(track.id)
  return <div className={cx('press flex min-h-[64px] items-center gap-2 pr-2 pl-2',
    state === 'right' ? '!border-success !bg-success-soft' : state === 'wrong' ? '!border-danger !bg-danger-soft' : '')}>
    <button type="button" onClick={() => playTrack(track)} aria-label={`보기 ${index + 1} 듣기`}
      className={cx('grid size-12 shrink-0 place-items-center rounded-full', playing === 'active' ? 'bg-primary text-on-color' : 'bg-primary-soft text-primary')}><Volume2 size={22} /></button>
    <button type="button" disabled={disabled} onClick={onChoose} className="flex min-h-12 flex-1 items-center justify-between rounded-xl px-2 text-left text-[17px] font-bold">
      <span>{index + 1}번</span>
      {disabled ? <span lang={item.locale} className="study-text text-[15px] font-semibold text-ink-2">{item.text}</span> : <span className="text-sm font-bold text-ink-3">이걸로 선택</span>}
    </button>
  </div>
}

/** Step 3: the quiz itself. Choices are graded on tap; matching written answers are graded after IME composition. */
export function QuizPlayPage() {
  const { locale: param } = useParams()
  const [query] = useSearchParams()
  const navigate = useNavigate()
  const { config, language, invalid } = useLanguage(param)
  // Source: chosen units (?units=…) or the review list (?review=favorites|review|both).
  const reviewKind = isReviewKind(query.get('review')) ? query.get('review') as ReviewKind : undefined
  const ids = reviewKind ? [] : (query.get('units') ?? '').split(',').filter(Boolean)
  const paths = config.value?.modules.flatMap((module) => module.units).filter((unit) => ids.includes(unit.id)).map((unit) => unit.path)
  const unitPool = useResource(paths?.length ? paths.join('|') : undefined, useCallback((key: string) => loadUnits(key.split('|')).then((units) => [...new Map(units.flatMap((unit) => unit.items).map((item) => [item.id, item])).values()]), []))
  const review = useReviewItems(reviewKind ? param : undefined, reviewKind)
  // Review quizzes ask only saved items but draw wrong options from their whole units.
  const pool = reviewKind ? { value: review.value?.related, error: review.error, retry: review.retry } : unitPool
  // Review quizzes re-read the list for every round: items answered correctly in today's review leave it.
  const reviewScope = useCallback(() => reviewKind && review.value
    ? new Set(reviewIds(progress.get(), reviewKind).filter((id) => review.value!.related.some((item) => item.id === id)))
    : undefined, [reviewKind, review.value])
  const [setup] = useState(loadQuizSetup)
  const [questions, setQuestions] = useState<Question[]>()
  const [index, setIndex] = useState(0)
  const [answer, setAnswer] = useState<Answer>({ text: '', reveal: false })
  const [wrong, setWrong] = useState<string[]>([])
  const [learned, setLearned] = useState<string[]>([])
  const view = useView()
  const { ready, quizAnswered } = useProgress()
  const composing = useRef(false)
  const graded = useRef(false)
  const [isComposing, setIsComposing] = useState(false)
  const setupUrl = reviewKind ? `/practice/${param}/setup?review=${reviewKind}` : `/practice/${param}/setup?units=${ids.join(',')}`

  const begin = useCallback((items: LessonItem[], retry?: ReadonlySet<string>) => {
    const count = retry ? 'all' : setup.count
    setQuestions(buildQuiz(items, resolveModes(setup.prompt, setup.kinds), count, 4, Math.random, progress.get().quizAnswered, retry ?? reviewScope()))
    composing.current = false
    graded.current = false
    setIsComposing(false)
    setIndex(0)
    setWrong([])
    setLearned([])
    setAnswer({ text: '', reveal: false })
  }, [setup, reviewScope])
  useEffect(() => { if (ready && pool.value && !questions) begin(pool.value) }, [ready, pool.value, questions, begin])

  if (invalid) return <Navigate replace to="/languages" />
  if (!reviewKind && config.value && !paths?.length) return <Navigate replace to={`/practice/${param}`} />
  if (pool.error) return <FocusFrame close={setupUrl}><LoadError retry={pool.retry} /></FocusFrame>
  if (!questions || !language) return <FocusFrame close={setupUrl}><Loading /></FocusFrame>

  if (!questions.length) return <FocusFrame close={setupUrl}>
    <p className="py-16 text-center text-ink-2">{reviewKind && !reviewScope()?.size ? '복습 목록이 비어 있어요. 학습 중에 별을 누르거나 ‘몰라요’로 표시해 보세요.' : '문제를 만들 항목이 부족해요. 범위를 넓혀 주세요.'}</p>
    <FocusFooter><button type="button" onClick={() => navigate(setupUrl)} className="btn btn-ghost w-full">설정으로</button></FocusFooter>
  </FocusFrame>

  if (index >= questions.length) {
    const score = questions.length - wrong.length
    const total = pool.value?.length ?? 0
    const answered = pool.value?.filter(item => Boolean(quizAnswered?.[item.id])).length ?? 0
    // Where the quiz came from: the review list, the single unit, or the quiz tab.
    const sourceModule = ids.length === 1 ? config.value?.modules.find((module) => module.units.some((unit) => unit.id === ids[0])) : undefined
    const exit = reviewKind ? { to: '/review', label: '복습 목록으로' }
      : sourceModule ? { to: `/learn/${param}/${sourceModule.type}/${ids[0]}`, label: '단원으로 돌아가기' }
        : { to: `/practice/${param}`, label: '퀴즈 목록으로' }
    // How many items the next round can draw from (the review list as it is now, or the chosen units).
    const remaining = reviewKind ? reviewScope()?.size ?? 0 : total
    return <FocusFrame close={setupUrl}>
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <span className={cx('grid size-24 place-items-center rounded-full text-on-color', wrong.length ? 'bg-primary' : 'bg-success')}><Check size={52} strokeWidth={3} /></span>
        <h1 className="mt-6 text-[28px] font-extrabold">{wrong.length ? '퀴즈 완료!' : '완벽해요!'}</h1>
        <p className="mt-2 text-[17px] text-ink-2">{questions.length}문제 중 <b className="text-ink">{score}문제</b> 정답</p>
        <p className="mt-2 text-sm text-ink-2">선택 범위 누적 응시 {answered}/{total}개</p>
        {wrong.length > 0 && <p className="mt-1 text-[15px] text-ink-3">틀린 {wrong.length}개는 ‘모르는 항목’으로 표시했어요.</p>}
        {learned.length > 0 && <p className="mt-1 text-[15px] font-bold text-success">{learned.length}개를 ‘알아요’로 옮겼어요.</p>}
        {reviewKind === 'due' && <p className="mt-1 text-[15px] text-ink-2">{remaining ? `오늘 복습이 ${remaining}개 남았어요.` : '오늘 복습을 모두 마쳤어요.'}</p>}
      </div>
      <FocusFooter>
        <div className="grid gap-3">
          {remaining > 0 && <button type="button" onClick={() => begin(pool.value!)} className="btn btn-primary">{remaining > questions.length ? '다음 문제 풀기' : '한 번 더 풀기'}</button>}
          {/* In today's review the next round already is exactly the wrong ones. */}
          {wrong.length > 0 && reviewKind !== 'due' && <button type="button" onClick={() => begin(pool.value!, new Set(wrong))} className="btn btn-ghost">틀린 문제만 다시</button>}
          <button type="button" onClick={() => navigate(setupUrl)} className="btn btn-ghost">설정 바꾸기</button>
          <button type="button" onClick={() => navigate(exit.to)} className="btn btn-ghost">{exit.label}</button>
        </div>
      </FocusFooter>
    </FocusFrame>
  }

  const question = questions[index]
  const { item, mode } = question
  const written = isWritten(mode)
  const chinese = item.locale.startsWith('zh')
  const correctWritten = (text: string) => isCorrectWritten(item, text, setup.chineseAnswer)
  const checked = answer.result !== undefined
  const correct = answer.result === 'correct'
  const grade = (result: 'correct' | 'wrong', change: Partial<Answer> = {}) => {
    if (graded.current) return
    graded.current = true
    progress.recordQuiz(item.id)
    if (result === 'wrong') { setWrong([...wrong, item.id]); progress.mark(item.id, 'review') }
    // Correct answers advance the review schedule; typed answers can't be guessed, so they count double.
    else if (progress.quizCorrect(item.id, written ? 2 : 1)) setLearned((list) => [...list, item.id])
    setAnswer({ ...answer, ...change, result, reveal: true })
    if (!promptIsAudio(mode)) playTrack(toTrack(item))
  }
  const choose = (optionIndex: number) => { if (!checked) grade(optionIndex === question.answer ? 'correct' : 'wrong', { choice: optionIndex }) }
  const type = (text: string, nativeComposing = false) => {
    if (checked || graded.current) return
    if (shouldAutoGradeWritten(item, text, setup.chineseAnswer, composing.current || nativeComposing)) grade('correct', { text })
    else setAnswer({ ...answer, text })
  }
  const submit = () => {
    if (!checked && !composing.current && answer.text.trim()) grade(correctWritten(answer.text) ? 'correct' : 'wrong')
  }
  const next = () => {
    composing.current = false
    graded.current = false
    setIsComposing(false)
    const following = questions[index + 1]
    setIndex(index + 1)
    setAnswer({ text: '', reveal: false })
    if (following && promptIsAudio(following.mode)) playTrack(toTrack(following.item))
    else audio.stop()
  }
  const pronunciation = view.pronunciation && item.pronunciation

  return <FocusFrame close={setupUrl} top={<ProgressBar value={(index + (checked ? 1 : 0)) / questions.length} label="퀴즈 진행" tone="bg-success" className="flex-1" />}>
    <div className="flex-1 pt-1">
      <p className="flex justify-between gap-2 text-sm font-bold text-ink-3"><span>{modeLabel(mode, language.name)}</span><span className="tabular-nums">{index + 1}/{questions.length}</span></p>

      <div className="mt-5 min-h-[96px]">
        {promptIsAudio(mode) ? <div className="flex items-center gap-4">
          <AudioButton track={toTrack(item)} size="xl" />
          <button type="button" aria-label="느리게 듣기" onClick={() => playSlow(item)}
            className="grid size-14 place-items-center rounded-full bg-primary-soft text-primary hover:bg-primary hover:text-on-color"><Snail size={26} strokeWidth={2.2} /></button>
          {mode === 'listen-meaning' && !answer.reveal && <button type="button" onClick={() => setAnswer({ ...answer, reveal: true })} className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-bold text-ink-3 hover:bg-bg-2"><Eye size={17} />글자 보기</button>}
          {mode === 'listen-meaning' && answer.reveal && <p lang={item.locale} className="study-text min-w-0 flex-1 text-xl font-bold">{item.text}</p>}
        </div>
          : mode === 'read-meaning' ? <button type="button" onClick={() => playTrack(toTrack(item))} className="text-left">
            <span lang={item.locale} className="study-text block text-[28px] leading-snug font-extrabold">{item.text}</span>
            {checked && pronunciation && <span className="mt-1 block text-[15px] text-ink-3">{item.pronunciation}</span>}
          </button>
            : <p className="text-[26px] leading-snug font-extrabold">{item.translation}</p>}
      </div>

      {written ? <div className="mt-5">
        <textarea value={answer.text} onChange={(event) => type(event.target.value, (event.nativeEvent as InputEvent).isComposing === true)} disabled={checked}
          lang={item.locale} rows={2} autoCapitalize="off" autoCorrect="off" spellCheck={false} placeholder={chinese ? setup.chineseAnswer === 'hanzi' ? '한자로 입력' : '한자 또는 병음으로 입력' : `${language.name}로 입력`}
          onCompositionStart={() => { composing.current = true; setIsComposing(true) }}
          onCompositionEnd={(event) => { composing.current = false; setIsComposing(false); type(event.currentTarget.value) }}
          onKeyDown={(event) => {
            if (composing.current || event.nativeEvent.isComposing || event.keyCode === 229) return
            if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); submit() }
          }}
          className="study-text w-full resize-none rounded-[20px] border-2 border-line bg-bg-2 px-4 py-3 text-[19px] font-semibold outline-none focus:border-primary focus:bg-surface disabled:opacity-80" />
        <p className="mt-2 text-sm text-ink-3">{chinese ? (setup.chineseAnswer === 'hanzi' ? '한자가 맞으면 바로 정답 처리돼요.' : '한자나 병음이 맞으면 바로 정답 처리돼요. 병음 성조는 생략할 수 있어요.') : '띄어쓰기·문장부호·악센트는 채점하지 않아요. 맞으면 바로 정답 처리돼요.'}</p>
      </div>
        : mode === 'meaning-audio-pick' ? <div className="mt-5 space-y-3">
          {question.options.map((option, optionIndex) => <AudioOption key={option.id} item={option} index={optionIndex} disabled={checked} onChoose={() => choose(optionIndex)}
            state={checked && optionIndex === question.answer ? 'right' : checked && answer.choice === optionIndex ? 'wrong' : 'idle'} />)}
        </div>
          : <div role="radiogroup" aria-label="보기" className="mt-5 space-y-3">
            {question.options.map((option, optionIndex) => {
              const right = checked && optionIndex === question.answer
              const bad = checked && answer.choice === optionIndex && !correct
              const original = choosesOriginal(mode)
              return <button key={option.id} type="button" role="radio" aria-checked={answer.choice === optionIndex} disabled={checked} onClick={() => choose(optionIndex)}
                className={cx('press flex min-h-[60px] w-full items-center gap-3 px-4 text-left text-[17px] font-semibold',
                  right ? '!border-success !bg-success-soft text-success' : bad ? '!border-danger !bg-danger-soft text-danger' : '')}>
                <span className={cx('grid size-7 shrink-0 place-items-center rounded-lg border-2 text-sm font-extrabold', right || bad ? 'border-current' : 'border-line text-ink-3')}>{optionIndex + 1}</span>
                <span lang={original ? option.locale : 'ko'} className={original ? 'study-text' : undefined}>{original ? option.text : option.translation}</span>
              </button>
            })}
          </div>}
    </div>

    <div className="sticky bottom-0 z-10 -mx-4 mt-6 bg-bg px-4">
    {checked
      ? <div role="status" className={cx('animate-slide-up safe-bottom -mx-4 border-t-2 px-4 pt-4 pb-4', correct ? 'border-success/30 bg-success-soft' : 'border-danger/30 bg-danger-soft')}>
        {/* One coloured panel: verdict (tap to hear the answer) and the continue button, no gap or divider between. */}
        <button type="button" onClick={() => playTrack(toTrack(item))} aria-label={`${item.text} 듣기`} className="block w-full rounded-xl text-left">
          <span className={cx('flex items-center gap-2 text-xl font-extrabold', correct ? 'text-success' : 'text-danger')}>{correct ? '정답이에요!' : '아쉬워요'}<Volume2 size={20} className="opacity-70" /></span>
          <span lang={item.locale} className="study-text mt-1 block text-[18px] font-bold">{item.text}</span>
          {item.pronunciation && <span className="block text-sm text-ink-2">{item.pronunciation}</span>}
          <span className="block text-[15px] font-semibold text-ink-2">{item.translation}</span>
        </button>
        {/* Focused for Enter-to-continue; no focus outline (it framed the un-pressed size and looked off). */}
        <button type="button" autoFocus onClick={next} className={cx('btn mt-4 w-full focus-visible:outline-none', correct ? 'btn-success' : 'btn-danger')}>계속</button>
      </div>
      : <FocusFooter>
        {written ? <div className="grid grid-cols-2 gap-3">
          <button type="button" disabled={isComposing} onClick={() => grade('wrong')} className="btn btn-ghost">모르겠어요</button>
          <button type="button" disabled={isComposing || !answer.text.trim()} onClick={submit} className="btn btn-success">확인</button>
        </div>
          : <p className="py-3 text-center text-sm font-semibold text-ink-3">답을 누르면 바로 채점돼요</p>}
      </FocusFooter>}
    </div>
  </FocusFrame>
}
