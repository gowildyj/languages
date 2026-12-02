import { Check, Copy } from 'lucide-react'
import { useState } from 'react'
import { TEMPLATES } from './templates.ts'

async function copy(text: string) {
  try { await navigator.clipboard.writeText(text); return true }
  catch {
    const area = Object.assign(document.createElement('textarea'), { value: text })
    document.body.append(area)
    area.select()
    const ok = document.execCommand('copy')
    area.remove()
    return ok
  }
}

/** Copy-ready JSON for each content type, matching the schema the validator enforces. */
export function Templates() {
  const [copied, setCopied] = useState<string>()
  return <div className="space-y-2">
    <p className="text-sm leading-relaxed text-ink-2">항목 ID는 단원 ID로 시작해야 하고, manifest의 count는 항목 수와 같아야 해요. 등록 후 <code className="rounded bg-bg-2 px-1 font-mono text-[13px]">npm run validate-content</code>로 검사하세요.</p>
    {TEMPLATES.map((template) => {
      const text = JSON.stringify(template.body, null, 2)
      return <details key={template.id} className="group rounded-2xl border-2 border-line">
        <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4">
          <span className="min-w-0 flex-1"><span className="block font-bold">{template.title}</span><span className="block truncate font-mono text-xs text-ink-3">{template.file}</span></span>
          <button type="button" onClick={(event) => { event.preventDefault(); void copy(text).then((ok) => { if (ok) { setCopied(template.id); setTimeout(() => setCopied(undefined), 1500) } }) }}
            className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-primary-soft px-3.5 text-sm font-bold text-primary">
            {copied === template.id ? <><Check size={16} strokeWidth={3} />복사됨</> : <><Copy size={16} />복사</>}
          </button>
        </summary>
        <pre className="max-h-72 overflow-auto border-t-2 border-line px-4 py-3 font-mono text-[12px] leading-relaxed text-ink-2">{text}</pre>
      </details>
    })}
  </div>
}
