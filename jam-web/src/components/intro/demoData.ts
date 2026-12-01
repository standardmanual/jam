import { d, t } from '@/lib/i18n'
import type { BadgeRevealItem } from '@/components/ui/BadgeRevealCarousel'

/**
 * /intro 데모 데이터 (티켓 20261130_1518). 실제 계정 데이터가 아니고 DB·Strava를 부르지 않는다.
 * 배지 그림은 서비스 아이템 배지 그림 가운데 JAM 표식만 있는 것을 /public/intro/badges/ 로컬 파일로 쓴다(런타임에 외부 주소를 부르지 않는다, 사람 형상·브랜드 글자 없음).
 */

/** 문장 속 슬롯이 돌아가며 보여 줄 배지 그림(0.2초마다 교체). 서비스 아이템 배지 그림을 256px webp로 줄여 로컬에 둔 파일이다 */
export const DEMO_SLOT_IMAGES = [
  '/intro/badges/acorn-blue.webp',
  '/intro/badges/leaf-green.webp',
  '/intro/badges/acorn-orange.webp',
  '/intro/badges/glove-sky.webp',
  '/intro/badges/barrel-red.webp',
  '/intro/badges/straw-red.webp',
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

/** 철학 마디 ④ 피드 행의 배지 그림(행 순서대로). 서비스 피드 행의 48px lead 자리에 쓴다 */
export const DEMO_FEED_IMAGES = [
  '/intro/badges/acorn-blue.webp',
  '/intro/badges/leaf-green.webp',
  '/intro/badges/glove-sky.webp',
  '/intro/badges/straw-red.webp',
] as const

/** 철학 마디 ④ 피드 행(문구·등급은 ko.ts). 실제 계정 데이터가 아니다 */
export const DEMO_FEED_ROWS = d.intro.philosophy.feedRows

/** 철학 마디 ⑤ 트라이브 카드 그림(트라이브 순서대로). 각 트라이브 소속 아이템 배지 그림을 256px webp로 줄여 로컬에 둔 파일이다 */
const DEMO_TRIBE_IMAGES = [
  '/intro/badges/tribes/tribe-1.webp',
  '/intro/badges/tribes/tribe-2.webp',
  '/intro/badges/tribes/tribe-3.webp',
  '/intro/badges/tribes/tribe-4.webp',
  '/intro/badges/tribes/tribe-5.webp',
] as const

/** 철학 마디 ⑤ 트라이브 카드 5장(2026-11-30 서비스 실제 트라이브 이름·한 줄 소개) */
export const DEMO_TRIBES = d.intro.philosophy.tribes.map((tribe, i) => ({ ...tribe, imageSrc: DEMO_TRIBE_IMAGES[i] }))
