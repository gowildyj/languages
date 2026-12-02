import { CircleAlert, CircleCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { playTrack } from '../../components/learning/AudioButton.tsx'
import { LanguageBadge } from '../../components/ui/LanguageBadge.tsx'
import type { Language } from '../../types/content.ts'

function useVoices() {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() => typeof speechSynthesis === 'undefined' ? [] : speechSynthesis.getVoices())
  useEffect(() => {
    if (typeof speechSynthesis === 'undefined') return
    const update = () => setVoices(speechSynthesis.getVoices())
    speechSynthesis.addEventListener('voiceschanged', update)
    return () => speechSynthesis.removeEventListener('voiceschanged', update)
  }, [])
  return voices
}

/** Shows which learning languages have a device voice, with a test button. */
export function VoiceStatus({ languages }: { languages: Language[] }) {
  const voices = useVoices()
  const supported = typeof speechSynthesis !== 'undefined'
  return <ul className="divide-y divide-line">
    {languages.map((language) => {
      const code = language.locale.split('-')[0]
      const count = voices.filter((voice) => voice.lang.replace('_', '-').toLowerCase().startsWith(code)).length
      const known = supported && voices.length > 0
      return <li key={language.locale} className="flex items-center gap-3 py-3">
        <LanguageBadge language={language} size="sm" />
        <span className="min-w-0 flex-1">
          <span className="block font-bold">{language.name}</span>
          <span className="flex items-center gap-1 text-sm text-ink-2">
            {!supported ? <><CircleAlert size={15} className="text-danger" />이 브라우저는 음성을 지원하지 않아요</>
              : !known ? '들어보기로 음성을 확인하세요'
                : count ? <><CircleCheck size={15} className="text-success" />음성 {count}개 사용 가능</>
                  : <><CircleAlert size={15} className="text-danger" />기기에 음성이 없어요</>}
          </span>
        </span>
        <button type="button" onClick={() => playTrack({ id: `voice-test-${language.locale}`, locale: language.locale, text: language.greeting.text })}
          className="inline-flex min-h-11 items-center rounded-full px-3.5 text-sm font-bold text-primary hover:bg-primary-soft">들어보기</button>
      </li>
    })}
  </ul>
}
