/**
 * Language identity colour. A language may set `color` in languages.json; otherwise a stable
 * colour is derived from the locale: the hue comes from a hash, while lightness and chroma are
 * fixed so every derived colour has the same visual weight and keeps ≥3:1 contrast with white.
 */
export function languageColor(locale: string, override?: string) {
  if (override) return override
  let hash = 0
  for (const char of locale) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return `oklch(0.6 0.17 ${hash % 360})`
}
