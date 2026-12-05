import { BedDouble, Bike, Bus, Camera, Coffee, CreditCard, Handshake, HeartPulse, House, Package, Plane, ShoppingBag, UtensilsCrossed } from 'lucide-react'
import type { ThemeId, Unit } from '../../types/content.ts'

export type SituationId = 'daily' | 'travel'

export const SITUATIONS: { id: SituationId; title: string; description: string }[] = [
  { id: 'daily', title: '일상', description: '그 나라에서 생활하듯 매일 쓰는 말' },
  { id: 'travel', title: '여행', description: '여행지에서 바로 꺼내 쓰는 말' },
]

/**
 * Shared themes, in display order. A theme belongs to one or both situations, so a unit tagged
 * `cafe` shows up under 일상 › 카페 and 여행 › 카페 alike, while `lodging` is travel only.
 */
export const THEMES: Record<ThemeId, { title: string; icon: typeof Coffee; situations: SituationId[] }> = {
  greetings: { title: '인사·소통', icon: Handshake, situations: ['daily', 'travel'] },
  cafe: { title: '카페', icon: Coffee, situations: ['daily', 'travel'] },
  restaurant: { title: '식당', icon: UtensilsCrossed, situations: ['daily', 'travel'] },
  shopping: { title: '쇼핑', icon: ShoppingBag, situations: ['daily', 'travel'] },
  money: { title: '결제·통신', icon: CreditCard, situations: ['daily', 'travel'] },
  transport: { title: '교통·길 찾기', icon: Bus, situations: ['daily', 'travel'] },
  'home-school': { title: '집·학교', icon: House, situations: ['daily'] },
  hobby: { title: '여가·액티비티', icon: Bike, situations: ['daily', 'travel'] },
  delivery: { title: '배달', icon: Package, situations: ['daily'] },
  airport: { title: '공항', icon: Plane, situations: ['travel'] },
  lodging: { title: '숙소', icon: BedDouble, situations: ['travel'] },
  sightseeing: { title: '관광', icon: Camera, situations: ['travel'] },
  health: { title: '병원·긴급', icon: HeartPulse, situations: ['daily', 'travel'] },
}

export const THEME_ORDER = Object.keys(THEMES) as ThemeId[]

export const isTheme = (value: string | undefined): value is ThemeId => !!value && value in THEMES

/** Themes that have at least one unit in the given list, in display order. */
export const themesIn = (units: Pick<Unit, 'themes'>[], situation?: SituationId) => {
  const used = new Set(units.flatMap((unit) => unit.themes ?? []))
  return THEME_ORDER.filter((theme) => used.has(theme) && (!situation || THEMES[theme].situations.includes(situation)))
}
