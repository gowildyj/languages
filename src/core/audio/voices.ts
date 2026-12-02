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
