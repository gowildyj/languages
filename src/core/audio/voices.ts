type VoiceLike = { lang: string; name: string; voiceURI?: string; default?: boolean; localService?: boolean }

const normalize = (tag: string) => tag.replaceAll('_', '-').toLowerCase()

/** Chinese voices that are not Mandarin (Cantonese) or use a different standard. */
const CANTONESE = /yue|cantonese|粵|粤|hong ?kong|香港/i

/**
 * Ranks device voices for a learning locale. Exact locale wins; for zh-CN, Cantonese/Hong Kong
 * voices are pushed to the end so a missing zh-CN voice never silently falls back to Cantonese.
 * Higher-quality voices (Google, neural, premium, enhanced) get a small bonus.
 */
export function rankVoices<T extends VoiceLike>(voices: T[], locale: string): T[] {
  const target = normalize(locale)
  const [language, region] = target.split('-')
  const score = (voice: T) => {
    const lang = normalize(voice.lang)
    const [voiceLanguage, ...rest] = lang.split('-')
    const sameLanguage = voiceLanguage === language || (language === 'zh' && voiceLanguage === 'cmn')
    if (!sameLanguage) return -1
    let value = lang === target || (rest.includes(region) && !rest.includes('hk')) ? 100 : 50
    if (language === 'zh') {
      if (rest.includes('hk') || CANTONESE.test(voice.name) || CANTONESE.test(lang)) value -= 45
      else if (region === 'cn' && rest.includes('tw')) value -= 15
    }
    if (/google|neural|natural|premium|enhanced|siri/i.test(voice.name)) value += 5
    return value
  }
  return voices.map((voice) => ({ voice, value: score(voice) })).filter(({ value }) => value >= 0)
    .sort((a, b) => b.value - a.value).map(({ voice }) => voice)
}

/** The voice to use: the learner's saved choice if still installed, else the best ranked one. */
export function chooseVoice<T extends VoiceLike>(voices: T[], locale: string, preferredURI?: string, alternate = false): T | undefined {
  const ranked = rankVoices(voices, locale)
  const preferred = preferredURI ? ranked.find((voice) => (voice.voiceURI ?? voice.name) === preferredURI) : undefined
  const primary = preferred ?? ranked[0]
  if (!alternate) return primary
  return ranked.find((voice) => voice !== primary && normalize(voice.lang) === normalize(primary?.lang ?? '')) ?? primary
}

export type Gender = 'male' | 'female'

/**
 * Browsers don't expose a voice's gender, so it is inferred from its name: explicit words
 * ("female", "male") or well-known voice names on Windows (Microsoft …), macOS/iOS and others.
 * Unknown names (e.g. "Google français", Android "fr-fr-x-frc-local") return undefined.
 */
const FEMALE = new Set(['amelie', 'amélie', 'audrey', 'aurelie', 'aurélie', 'marie', 'julie', 'denise', 'hortense', 'eloise', 'éloise', 'celine', 'céline', 'vivienne', 'brigitte', 'coralie', 'josephine', 'yvette',
  'milena', 'katya', 'svetlana', 'irina', 'dariya', 'ekaterina',
  'kanya', 'narisa', 'premwadee', 'achara', 'pattara',
  'tingting', 'ting', 'meijia', 'mei', 'sinji', 'xiaoxiao', 'xiaoyi', 'xiaohan', 'xiaomo', 'xiaoxuan', 'huihui', 'yaoyao', 'lili', 'hsiaochen', 'hanhan', 'yating', 'hiumaan',
  'yuna', 'sora', 'heami', 'sunhi', 'jimin', 'seoyeon', 'sandy', 'shelley', 'flo', 'grandma', 'samantha', 'karen', 'moira', 'tessa', 'fiona', 'victoria', 'anna', 'lea', 'léa', 'zira', 'aria', 'jenny', 'helena', 'laura', 'elsa', 'paulina', 'monica', 'luciana', 'joana'])
const MALE = new Set(['thomas', 'daniel', 'henri', 'paul', 'claude', 'jean', 'nicolas', 'antoine', 'jerome', 'jérôme', 'yves', 'alain', 'remy', 'rémy', 'maurice',
  'yuri', 'dmitry', 'pavel', 'maxim',
  'niwat',
  'kangkang', 'yunxi', 'yunyang', 'yunjian', 'yunhao', 'yunze', 'yunfeng', 'zhiwei', 'wanlung', 'li-mu', 'limu',
  'injoon', 'hyunsu', 'minsu', 'eddy', 'reed', 'rocko', 'grandpa', 'alex', 'fred', 'aaron', 'arthur', 'gordon', 'oliver', 'david', 'mark', 'guy', 'george', 'jorge', 'diego', 'luca', 'felipe'])

export function voiceGender(name: string): Gender | undefined {
  const lower = name.toLocaleLowerCase()
  if (/female|woman|여성|女/.test(lower)) return 'female'
  if (/\bmale\b|\bman\b|남성|男/.test(lower)) return 'male'
  const words = lower.split(/[^\p{L}-]+/u).flatMap((word) => [word, ...word.split('-')])
  if (words.some((word) => FEMALE.has(word))) return 'female'
  if (words.some((word) => MALE.has(word))) return 'male'
  return undefined
}

export type VoiceChoice<T> = { voice?: T; pitch: number }

/**
 * Picks the voice for one utterance. For lines spoken by a man or a woman (`gender`):
 * 1) the learner's chosen voice for that gender, 2) an installed voice recognised as that
 * gender, 3) otherwise the usual voice with its pitch lowered (male) or raised (female).
 */
export function pickVoice<T extends VoiceLike>(voices: T[], locale: string, options: {
  preferred?: string; alternate?: boolean; gender?: Gender; genderPreferred?: Partial<Record<Gender, string>>
} = {}): VoiceChoice<T> {
  const ranked = rankVoices(voices, locale)
  const key = (voice: T) => voice.voiceURI ?? voice.name
  const { gender } = options
  if (!gender) return { voice: chooseVoice(voices, locale, options.preferred, options.alternate), pitch: 1 }
  const chosen = options.genderPreferred?.[gender]
  const explicit = chosen ? ranked.find((voice) => key(voice) === chosen) : undefined
  if (explicit) return { voice: explicit, pitch: 1 }
  const best = ranked[0]
  const sameLocale = ranked.filter((voice) => best && normalize(voice.lang) === normalize(best.lang))
  const matched = sameLocale.find((voice) => voiceGender(voice.name) === gender) ?? ranked.find((voice) => voiceGender(voice.name) === gender)
  if (matched) return { voice: matched, pitch: 1 }
  const base = chooseVoice(voices, locale, options.preferred)
  const baseGender = base ? voiceGender(base.name) : undefined
  return { voice: base, pitch: baseGender === gender ? 1 : gender === 'male' ? 0.8 : 1.2 }
}
