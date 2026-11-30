import { d, t } from '@/lib/i18n'
import type { BadgeRevealItem } from '@/components/ui/BadgeRevealCarousel'

/**
 * /intro 데모 데이터 (티켓 20261130_1518). 실제 계정 데이터가 아니고 DB·Strava를 부르지 않는다.
 * 배지 그림은 서비스에 이미 있는 그림만 쓴다(사람·풍경 이미지와 브랜드 이름 없음).
 */

/** 문장 속 슬롯이 돌아가며 보여 줄 배지 그림(0.2초마다 교체) */
export const DEMO_SLOT_IMAGES = [
  '/badges/sample/s001.png',
  '/badges/sample/s003.png',
  '/badges/sample/s004.png',
  '/badges/sample/s005.png',
] as const

/** 투데이 판의 챕터 게이지 카드 값 */
export const DEMO_CHAPTER = {
  tribeName: d.intro.open.tribeName,
  chapterNo: 1,
  filled: 420,
  required: 1000,
} as const

/** 획득 캐러셀의 배지 카드 */
export const DEMO_REVEAL_ITEMS: BadgeRevealItem[] = d.intro.open.demoBadges.map((badge, i) => ({
  id: badge.id,
  name: badge.name,
  description: badge.description,
  imageUrl: DEMO_SLOT_IMAGES[i],
  rarity: 'common',
}))

/** 마지막 JAM 카드 */
export const DEMO_JAM = { value: '138', message: t(d.today.syncJamEarned, { n: '138' }) }
