import { CircleAlert, Download, ExternalLink, FileUp, GitPullRequest } from 'lucide-react'
import { useRef, useState } from 'react'
import { LanguageFlag } from '../../components/ui/LanguageFlag.tsx'
import { cx } from '../../components/ui/cx.ts'
import { CSV_GUIDE, contentToRows, csvToRows, planImport, toCsv } from '../../core/content/csv.ts'
import type { ImportPlan } from '../../core/content/csv.ts'
import { loadLanguageFile, loadUnits } from '../../core/content/load.ts'
import { CONTENT_REPO, PublishError, createPublisher } from '../../core/content/publish.ts'
import { readLocal, writeLocal } from '../../core/storage/local.ts'
import type { Collection, Language, LanguageConfig } from '../../types/content.ts'

async function loadAll(locales: string[]) {
  const configs = new Map<string, LanguageConfig>()
  const units = new Map<string, Collection>()
  for (const locale of locales) {
    const config = await loadLanguageFile(locale)
    configs.set(locale, config)
    const paths = config.modules.flatMap((module) => module.units.map((unit) => unit.path))
    ;(await loadUnits(paths)).forEach((unit, index) => units.set(paths[index], unit))
  }
  return { configs, units }
}

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }))
  Object.assign(document.createElement('a'), { href: url, download: name }).click()
  URL.revokeObjectURL(url)
}

const STATUS = { new: '새 단원', changed: '변경', same: '그대로' } as const
const TOKEN_HELP = 'https://github.com/settings/personal-access-tokens/new'

/** Export content as CSV, edit it in a spreadsheet, import it back and publish it as a pull request. */
export function ContentCsv({ languages, current }: { languages: Language[]; current?: string }) {
  const [locale, setLocale] = useState(current ?? languages[0]?.locale)
  const [plan, setPlan] = useState<ImportPlan & { file: string }>()
  const [busy, setBusy] = useState<string>()
  const [token, setToken] = useState(() => (readLocal('content-token') as string | undefined) ?? '')
  const [result, setResult] = useState<{ ok: boolean; text: string; url?: string }>()
  const file = useRef<HTMLInputElement>(null)

  const exportCsv = async () => {
    setBusy('export')
    try {
      const { configs, units } = await loadAll([locale])
      const rows = contentToRows(configs.get(locale)!, [...units.values()])
      download(`languages-${locale}-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(rows))
    } finally { setBusy(undefined) }
  }
  const importCsv = async (input: HTMLInputElement) => {
    const chosen = input.files?.[0]
    input.value = ''
    if (!chosen) return
    setBusy('import'); setResult(undefined)
    try {
      const { rows, unknownColumns } = csvToRows(await chosen.text())
      const { configs, units } = await loadAll(languages.map((language) => language.locale))
      const next = planImport(rows, configs, units)
      if (unknownColumns.length) next.warnings.unshift({ message: `알 수 없는 열은 무시했어요: ${unknownColumns.join(', ')}` })
      if (!rows.length) next.errors.push({ message: '데이터가 있는 줄이 없어요.' })
      setPlan({ ...next, file: chosen.name })
    } catch {
      setPlan({ files: new Map(), changes: [], warnings: [], errors: [{ message: 'CSV 파일을 읽지 못했어요.' }], file: chosen.name })
    } finally { setBusy(undefined) }
  }
  const publish = async () => {
    if (!plan) return
    setBusy('publish'); setResult(undefined)
    try {
      writeLocal('content-token', token.trim())
      const lines = plan.changes.filter((change) => change.status !== 'same')
        .map((change) => `- ${STATUS[change.status]} \`${change.id}\` ${change.title}: ${change.count}개 (+${change.added} ~${change.changed} -${change.removed})`)
      const pr = await createPublisher(token.trim()).pullRequest(plan.files, `콘텐츠 업데이트 (${plan.file})`,
        `앱의 CSV 불러오기로 만든 변경입니다.\n\n${lines.join('\n')}\n\n검사가 통과하면 병합하세요. 병합 후 자동 배포됩니다.`)
      setResult({ ok: true, text: `PR(#${pr.number})을 만들었어요. 검사(✓)가 통과하면 GitHub에서 Merge하세요. 배포가 끝나면 앱에 새 버전 알림이 떠요.`, url: pr.url })
      setPlan(undefined)
    } catch (error) {
      setResult({ ok: false, text: error instanceof PublishError ? error.message : 'PR을 만들지 못했어요.' })
    } finally { setBusy(undefined) }
  }
  const changed = plan?.changes.filter((change) => change.status !== 'same') ?? []

  return <div className="space-y-5">
    <p className="text-[15px] leading-relaxed text-ink-2">학습 콘텐츠를 CSV로 받아 엑셀·구글 시트에서 고치거나 줄을 추가한 뒤, 다시 불러와 등록해요. 한 줄이 항목 하나예요.</p>

    <div>
      <p className="mb-2 text-[15px] font-bold">1. 내보내기</p>
      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
        {languages.map((language) => <button key={language.locale} type="button" onClick={() => setLocale(language.locale)} aria-pressed={language.locale === locale}
          className={cx('inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border-2 px-3 text-sm font-bold', language.locale === locale ? 'border-ink bg-ink text-bg' : 'border-line text-ink-2')}>
          <LanguageFlag language={language} size="sm" />{language.name}</button>)}
      </div>
      <button type="button" disabled={busy === 'export'} onClick={() => void exportCsv()} className="btn btn-ghost w-full"><Download size={18} />{busy === 'export' ? '만드는 중…' : 'CSV 내보내기'}</button>
    </div>

    <div>
      <p className="mb-2 text-[15px] font-bold">2. 불러오기</p>
      <button type="button" disabled={busy === 'import'} onClick={() => file.current?.click()} className="btn btn-ghost w-full"><FileUp size={18} />{busy === 'import' ? '검사 중…' : 'CSV 불러오기'}</button>
      <input ref={file} type="file" accept=".csv,text/csv" className="hidden" onChange={(event) => void importCsv(event.currentTarget)} />
      <p className="mt-2 text-[13px] leading-relaxed text-ink-3">CSV에 있는 단원은 그 줄들로 통째로 바뀌고(지운 줄은 삭제), CSV에 없는 단원은 그대로예요. item_slug를 비우면 ID를 자동으로 만들어요. 이미지는 저장소에 먼저 올려 두고 경로만 적어요.</p>
    </div>

    {plan && <div role="status" className={cx('rounded-2xl border-2 p-4', plan.errors.length ? 'border-danger/40 bg-danger-soft' : 'border-line bg-bg-2')}>
      <p className="truncate font-bold">{plan.file}</p>
      {plan.errors.length ? <>
        <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-danger"><CircleAlert size={16} />고칠 곳이 {plan.errors.length}개 있어요. 아무것도 반영하지 않았어요.</p>
        <ul className="mt-2 max-h-48 space-y-1 overflow-auto text-sm">{plan.errors.map((error, index) => <li key={index}>{error.row ? <b>{error.row}행 </b> : null}{error.message}</li>)}</ul>
      </> : !changed.length ? <p className="mt-1 text-sm text-ink-2">바뀐 내용이 없어요.</p> : <>
        <ul className="mt-2 space-y-1 text-sm">{changed.map((change) => <li key={change.id} className="flex items-baseline gap-2">
          <span className={cx('shrink-0 rounded-md px-1.5 py-0.5 text-xs font-bold', change.status === 'new' ? 'bg-primary-soft text-primary' : 'bg-surface text-ink-2')}>{STATUS[change.status]}</span>
          <span className="min-w-0 flex-1 truncate font-semibold">{change.title}</span>
          <span className="shrink-0 text-ink-3 tabular-nums">+{change.added} ~{change.changed} −{change.removed}</span>
        </li>)}</ul>
        <p className="mt-2 text-xs text-ink-3">바뀔 파일 {plan.files.size}개 · 단원 {plan.changes.length - changed.length}개는 그대로</p>
        {plan.warnings.length > 0 && <ul className="mt-2 space-y-0.5 text-xs text-ink-2">{plan.warnings.map((warning, index) => <li key={index}>주의: {warning.message}</li>)}</ul>}
        <div className="mt-4 border-t-2 border-line pt-4">
          <p className="mb-2 text-[15px] font-bold">3. GitHub에 반영</p>
          <input type="password" value={token} onChange={(event) => setToken(event.target.value)} placeholder="저장소 쓰기 토큰" aria-label="저장소 쓰기 토큰"
            autoComplete="off" spellCheck={false} className="min-h-12 w-full rounded-2xl border-2 border-line bg-surface px-4 font-mono text-base outline-none focus:border-primary" />
          <p className="mt-1.5 text-[13px] leading-relaxed text-ink-3">
            <a href={TOKEN_HELP} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-bold text-primary">세분화된 토큰 만들기<ExternalLink size={13} /></a>
            {' '}→ Repository access: {CONTENT_REPO.owner}/{CONTENT_REPO.repo}만 → Permissions: Contents·Pull requests를 Read and write. 이 기기에만 저장돼요.</p>
          <button type="button" disabled={!token.trim() || busy === 'publish'} onClick={() => void publish()} className="btn btn-primary mt-3 w-full"><GitPullRequest size={18} />{busy === 'publish' ? 'PR 만드는 중…' : 'PR 만들기'}</button>
        </div>
      </>}
    </div>}
    {result && <p role="alert" className={cx('text-sm font-bold', result.ok ? 'text-success' : 'text-danger')}>{result.text}
      {result.url && <a href={result.url} target="_blank" rel="noreferrer" className="ml-1 inline-flex items-center gap-1 text-primary underline">PR 열기<ExternalLink size={13} /></a>}</p>}

    <details className="rounded-2xl border-2 border-line">
      <summary className="min-h-12 cursor-pointer px-4 py-3 font-bold">CSV 열 설명</summary>
      <ul className="space-y-1 border-t-2 border-line px-4 py-3 text-sm text-ink-2">
        {Object.entries(CSV_GUIDE).map(([column, text]) => <li key={column}><code className="font-mono text-[13px] font-bold text-ink">{column}</code> — {text}</li>)}
        <li>나머지 열은 이름 그대로예요(text 원문, translation 한국어 뜻, note 펼치면 보이는 설명, example1_text 예문…). 내보낸 파일을 보면 쉬워요.</li>
      </ul>
    </details>
  </div>
}
