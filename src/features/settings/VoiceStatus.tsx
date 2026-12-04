import { CircleAlert, CircleCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { playTrack } from '../../components/learning/AudioButton.tsx'
import { LanguageFlag } from '../../components/ui/LanguageFlag.tsx'
import { MEANING_LOCALE } from '../../core/audio/engine.ts'
import { SYSTEM_VOICE, chooseVoice, pickVoice, rankVoices, voiceGender, voiceQuality } from '../../core/audio/voices.ts'
import type { Gender } from '../../core/audio/voices.ts'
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

type VoiceEntry = { locale: string; name: string; sample: string; badge: React.ReactNode; genders: boolean }

/**
 * Per language: whether a device voice exists, which one is used (changeable), and a test button.
 * Korean is listed too — it reads the meanings when "뜻 읽기" is on.
 */
export function VoiceStatus({ languages }: { languages: Language[] }) {
  const voices = useVoices()
  const prefs = usePrefs()
  const supported = typeof speechSynthesis !== 'undefined'
  const entries: VoiceEntry[] = [
    ...languages.map((language) => ({ locale: language.locale, name: language.name, sample: language.greeting.text, badge: <LanguageFlag language={language} size="sm" />, genders: true })),
    { locale: MEANING_LOCALE, name: '한국어 (뜻 읽기)', sample: '안녕하세요. 뜻을 이 목소리로 읽어 드려요.', genders: false,
      badge: <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-bg-2 text-[13px] font-extrabold text-ink-2 ring-2 ring-line">가</span> },
  ]
  return <ul className="divide-y-2 divide-line">
    {entries.map((language) => {
      const ranked = rankVoices(voices, language.locale)
      const current = chooseVoice(voices, language.locale, prefs.voices[language.locale])
      const system = prefs.voices[language.locale] === SYSTEM_VOICE
      const key = (voice: SpeechSynthesisVoice) => voice.voiceURI || voice.name
      return <li key={language.locale} className="py-3.5 first:pt-1 last:pb-1">
        <div className="flex items-center gap-3">
          {language.badge}
          <span className="min-w-0 flex-1">
            <span className="block font-bold">{language.name}</span>
            <span className="flex items-center gap-1 text-sm text-ink-2">
              {!supported ? <><CircleAlert size={15} className="text-danger" />이 브라우저는 음성을 지원하지 않아요</>
                : !voices.length ? '들어보기로 음성을 확인하세요'
                  : ranked.length ? <><CircleCheck size={15} className="shrink-0 text-success" /><span className="truncate">{ranked.map((voice) => voice.name).join(', ')}</span></>
                    : <><CircleAlert size={15} className="text-danger" />기기에 음성이 없어요</>}
            </span>
          </span>
          <button type="button" onClick={() => playTrack({ id: `voice-test-${language.locale}`, locale: language.locale, text: language.sample })}
            className="inline-flex min-h-11 items-center rounded-full px-3.5 text-sm font-bold text-primary hover:bg-primary-soft">들어보기</button>
        </div>
        {ranked.length > 0 && <div className="mt-2.5 space-y-2">
          <VoiceSelect label="기본 음성" voices={ranked} value={system ? SYSTEM_VOICE : current ? key(current) : ''}
            systemOption onChange={(value) => prefsStore.set({ voices: { ...prefs.voices, [language.locale]: value } })} />
          {language.genders && (['male', 'female'] as const).map((gender) => {
            const auto = pickVoice(voices, language.locale, { gender, preferred: prefs.voices[language.locale] })
            const matched = auto && voiceGender(auto.name) === gender
            const autoLabel = auto ? `자동: ${auto.name}${matched ? '' : ' (기본 음성)'}` : '자동: 기기 기본 음성'
            return <VoiceSelect key={gender} label={gender === 'male' ? '남성 문장' : '여성 문장'} voices={ranked} autoLabel={autoLabel}
              value={prefs.genderVoices[language.locale]?.[gender] ?? ''} dot={gender}
              onChange={(value) => prefsStore.set({ genderVoices: { ...prefs.genderVoices, [language.locale]: { ...prefs.genderVoices[language.locale], [gender]: value || undefined } } })} />
          })}
        </div>}
      </li>
    })}
  </ul>
}

function VoiceSelect({ label, voices, value, onChange, autoLabel, dot, systemOption }: {
  label: string; voices: SpeechSynthesisVoice[]; value: string; onChange: (value: string) => void; autoLabel?: string; dot?: Gender; systemOption?: boolean
}) {
  const key = (voice: SpeechSynthesisVoice) => voice.voiceURI || voice.name
  const guess = (voice: SpeechSynthesisVoice) => {
    const gender = voiceGender(voice.name)
    return gender === 'male' ? ' · 남성' : gender === 'female' ? ' · 여성' : ''
  }
  return <label className="flex items-center gap-2">
    <span className="flex w-[4.75rem] shrink-0 items-center gap-1.5 text-sm font-bold text-ink-2">
      {dot && <span aria-hidden className={`size-2 rounded-full ${dot === 'male' ? 'bg-[#3b82f6]' : 'bg-[#ec4899]'}`} />}{label}</span>
    <select value={value} onChange={(event) => onChange(event.target.value)}
      className="min-h-11 min-w-0 flex-1 rounded-xl border-2 border-line bg-bg-2 px-3 text-base font-medium">
      {autoLabel !== undefined && <option value="">{autoLabel}</option>}
      {systemOption && <option value={SYSTEM_VOICE}>기기 기본 음성 (손쉬운 사용 설정)</option>}
      {voices.map((voice) => <option key={key(voice)} value={key(voice)}>{voice.name} ({voice.lang}){guess(voice)}{voiceQuality(voice) >= 2 ? ' · 고음질' : ''}</option>)}
    </select>
  </label>
}
