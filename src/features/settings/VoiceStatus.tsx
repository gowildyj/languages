import { CircleAlert, CircleCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { playTrack } from '../../components/learning/AudioButton.tsx'
import { LanguageFlag } from '../../components/ui/LanguageFlag.tsx'
import { chooseVoice, rankVoices } from '../../core/audio/voices.ts'
import { prefsStore } from '../../core/storage/prefs.ts'
import { usePrefs } from '../../hooks/stores.ts'
import type { Language } from '../../types/content.ts'

function useVoices() {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() => typeof speechSynthesis === 'undefined' ? [] : speechSynthesis.getVoices())
  useEffect(() => {
    if (typeof speechSynthesis === 'undefined') return
    const update = () => setVoices(speechSynthesis.getVoices())
    speechSynthesis.addEventListener?.('voiceschanged', update)
    const timer = setTimeout(update, 500)
    return () => { clearTimeout(timer); speechSynthesis.removeEventListener?.('voiceschanged', update) }
  }, [])
  return voices
}

/** Per language: whether a device voice exists, which one is used (changeable), and a test button. */
export function VoiceStatus({ languages }: { languages: Language[] }) {
  const voices = useVoices()
  const prefs = usePrefs()
  const supported = typeof speechSynthesis !== 'undefined'
  return <ul className="divide-y-2 divide-line">
    {languages.map((language) => {
      const ranked = rankVoices(voices, language.locale)
      const current = chooseVoice(voices, language.locale, prefs.voices[language.locale])
      const key = (voice: SpeechSynthesisVoice) => voice.voiceURI || voice.name
      return <li key={language.locale} className="py-3.5 first:pt-1 last:pb-1">
        <div className="flex items-center gap-3">
          <LanguageFlag language={language} size="sm" />
          <span className="min-w-0 flex-1">
            <span className="block font-bold">{language.name}</span>
            <span className="flex items-center gap-1 text-sm text-ink-2">
              {!supported ? <><CircleAlert size={15} className="text-danger" />이 브라우저는 음성을 지원하지 않아요</>
                : !voices.length ? '들어보기로 음성을 확인하세요'
                  : ranked.length ? <><CircleCheck size={15} className="text-success" />음성 {ranked.length}개</>
                    : <><CircleAlert size={15} className="text-danger" />기기에 음성이 없어요</>}
            </span>
          </span>
          <button type="button" onClick={() => playTrack({ id: `voice-test-${language.locale}`, locale: language.locale, text: language.greeting.text })}
            className="inline-flex min-h-11 items-center rounded-full px-3.5 text-sm font-bold text-primary hover:bg-primary-soft">들어보기</button>
        </div>
        {ranked.length > 1 && <select aria-label={`${language.name} 음성 선택`} value={current ? key(current) : ''}
          onChange={(event) => prefsStore.set({ voices: { ...prefs.voices, [language.locale]: event.target.value } })}
          className="mt-2.5 min-h-11 w-full rounded-xl border-2 border-line bg-bg-2 px-3 text-base font-medium">
          {ranked.map((voice) => <option key={key(voice)} value={key(voice)}>{voice.name} ({voice.lang})</option>)}
        </select>}
      </li>
    })}
  </ul>
}
