import { ChevronRight, Download, RotateCcw, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageTitle, TopBar } from '../../components/layout/TopBar.tsx'
import { PlaybackSettings } from '../../components/learning/PlaybackSettings.tsx'
import { LanguageFlag } from '../../components/ui/LanguageFlag.tsx'
import { Segmented } from '../../components/ui/Segmented.tsx'
import { Sheet } from '../../components/ui/Sheet.tsx'
import { createBackup, resetLearning, restoreBackup } from '../../core/storage/backup.ts'
import { GOALS, prefsStore } from '../../core/storage/prefs.ts'
import { usePrefs, useProgress } from '../../hooks/stores.ts'
import { useCatalog } from '../../hooks/useLanguage.ts'
import { AppVersion } from './AppVersion.tsx'
import { ThemePicker } from './ThemePicker.tsx'
import { ContentCsv } from './ContentCsv.tsx'
import { SyncSettings } from './SyncSettings.tsx'
import { Templates } from './Templates.tsx'
import { VoiceStatus } from './VoiceStatus.tsx'

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="mb-8">
    <h2 className="mb-3 px-1 text-sm font-extrabold tracking-wide text-ink-3">{title}</h2>
    <div className="card px-5 py-4">{children}</div>
  </section>
}

export function SettingsPage() {
  const catalog = useCatalog()
  const prefs = usePrefs()
  const { favorites, heard } = useProgress()
  const file = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string }>()
  const [confirmReset, setConfirmReset] = useState(false)
  const current = catalog.value?.languages.find((language) => language.locale === prefs.language)

  const download = () => {
    const blob = new Blob([JSON.stringify(createBackup(), null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = Object.assign(document.createElement('a'), { href: url, download: `languages-backup-${new Date().toISOString().slice(0, 10)}.json` })
    link.click()
    URL.revokeObjectURL(url)
    setMessage({ tone: 'ok', text: '백업 파일을 저장했어요.' })
  }
  const upload = async (input: HTMLInputElement) => {
    const chosen = input.files?.[0]
    input.value = ''
    if (!chosen) return
    try { await restoreBackup(await chosen.text()); setMessage({ tone: 'ok', text: '백업을 불러왔어요.' }) }
    catch (error) { setMessage({ tone: 'error', text: error instanceof Error ? error.message : '백업을 불러오지 못했어요.' }) }
  }

  return <>
    <TopBar title={<span className="lg:hidden">설정</span>} />
    <div className="hidden lg:block"><PageTitle title="설정" /></div>

    <Section title="학습">
      <Link to="/languages" className="-mx-2 flex min-h-14 items-center gap-3 rounded-2xl px-2 hover:bg-bg-2">
        {current ? <LanguageFlag language={current} /> : <span className="size-10 rounded-full bg-bg-2" />}
        <span className="flex-1"><span className="block text-sm text-ink-2">학습 언어</span><span className="block text-[17px] font-extrabold">{current?.name ?? '선택 안 함'}</span></span>
        <ChevronRight size={22} className="text-ink-3" />
      </Link>
      <div className="mt-4 border-t-2 border-line pt-4">
        <p className="mb-2.5 text-[15px] font-bold">하루 학습 목표</p>
        <Segmented label="하루 학습 목표" value={prefs.dailyGoal} onChange={(dailyGoal) => prefsStore.set({ dailyGoal })}
          options={GOALS.map((goal) => ({ value: goal, label: `${goal}개` }))} />
      </div>
    </Section>

    <Section title="테마"><ThemePicker /></Section>

    <Section title="재생"><div className="py-1"><PlaybackSettings /></div></Section>

    <Section title="기기 음성">
      {catalog.value && <VoiceStatus languages={catalog.value.languages} />}
      <p className="mt-2 text-[13px] leading-relaxed text-ink-3">기기와 브라우저에 설치된 TTS 음성을 사용해요. 발음이 어색하면 다른 음성을 골라 보세요. 음성이 없으면 기기 설정의 텍스트 음성 변환에서 언어를 추가하세요.</p>
    </Section>


    <Section title="기기 동기화">
      <SyncSettings />
      <details className="mt-4 border-t-2 border-line pt-3">
        <summary className="flex min-h-11 cursor-pointer items-center text-sm font-bold text-ink-2">학습 기록 파일 백업 · 초기화</summary>
        <p className="mt-1 text-sm text-ink-2">즐겨찾기 {favorites.length}개 · 학습한 항목 {heard.length}개. 동기화를 쓰지 않을 때 파일로 옮길 수 있어요.</p>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
          <button type="button" onClick={download} className="btn btn-ghost"><Download size={18} />백업 내보내기</button>
          <button type="button" onClick={() => file.current?.click()} className="btn btn-ghost"><Upload size={18} />백업 불러오기</button>
        </div>
        <input ref={file} type="file" accept="application/json,.json" className="hidden" onChange={(event) => void upload(event.currentTarget)} />
        {message && <p role="status" className={message.tone === 'ok' ? 'mt-3 text-sm font-bold text-success' : 'mt-3 text-sm font-bold text-danger'}>{message.text}</p>}
        <button type="button" onClick={() => setConfirmReset(true)} className="mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-full px-1 text-sm font-bold text-danger"><RotateCcw size={16} />학습 기록 초기화</button>
      </details>
    </Section>

    <Sheet open={confirmReset} onClose={() => setConfirmReset(false)} title="학습 기록을 지울까요?">
      <p className="text-[15px] leading-relaxed text-ink-2">즐겨찾기, 단어 상태, 듣기 기록, 연속 학습일이 이 기기에서 모두 삭제돼요. 되돌릴 수 없으니 먼저 백업을 내보내 두세요. 동기화를 켜 두었다면 다음 동기화 때 다른 기기의 기록이 다시 합쳐져요.</p>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <button type="button" onClick={() => setConfirmReset(false)} className="btn btn-ghost">취소</button>
        <button type="button" onClick={() => { void resetLearning().then(() => { setConfirmReset(false); setMessage({ tone: 'ok', text: '학습 기록을 초기화했어요.' }) }) }} className="btn btn-danger">지우기</button>
      </div>
    </Sheet>

    <Section title="콘텐츠 데이터 (CSV)">
      {catalog.value && <ContentCsv languages={catalog.value.languages} current={prefs.language} />}
      <details className="mt-5 border-t-2 border-line pt-3">
        <summary className="flex min-h-11 cursor-pointer items-center text-sm font-bold text-ink-2">JSON 등록 양식 (직접 편집용)</summary>
        <div className="mt-2"><Templates /></div>
      </details>
    </Section>

    <Section title="앱 정보"><AppVersion /></Section>
  </>
}
