import { d, t } from '@/lib/i18n'
import type { BadgeRevealItem } from '@/components/ui/BadgeRevealCarousel'
import type { FeedCardView } from '@/lib/today/cardView'
import { resolveFeedLook } from '@/lib/today/feedLook'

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

/** 메뉴 마디 ⑧⑩⑪ 판 안 배지 칸. 그림 6장을 섞어 돌려 쓰고 같은 그림이 3번 이상 나란히 나오지 않는다 */
const MENU_BADGE_ORDER = [0, 3, 1, 4, 2, 5, 4, 1, 5, 2, 0, 3] as const
const MENU_BADGE_RARITIES = ['common', 'rare', 'common', 'epic', 'common', 'rare'] as const
export const DEMO_MENU_BADGES = MENU_BADGE_ORDER.map((imageIndex, i) => ({
  id: `menu-badge-${i}`,
  name: d.intro.menu.badgeNames[imageIndex],
  imageUrl: DEMO_SLOT_IMAGES[imageIndex],
  rarity: MENU_BADGE_RARITIES[(i + imageIndex) % MENU_BADGE_RARITIES.length],
  visitCount: (i % 3) + 1,
}))

/** 메뉴 마디 ⑧ 컬렉션 칸 */
export const DEMO_MENU_COLLECTIONS = d.intro.menu.collections.map((book, i) => ({
  ...book,
  imageUrl: DEMO_SLOT_IMAGES[i * 2],
}))

/** 메뉴 마디 ⑨ 장소 카드의 드랍 데모(PoiCard가 읽는 모양) */
export const DEMO_MENU_DROPS = DEMO_MENU_BADGES.slice(0, 6).map((badge, i) => ({
  id: `menu-drop-${i}`,
  badge_id: badge.id,
  badge_name: badge.name,
  badge_rarity: badge.rarity,
  badge_image_url: badge.imageUrl,
  dropper_name: null,
  dropped_at: '2026-11-30T00:00:00.000Z',
  serial: null,
  serial_prefix: null,
  serial_number: null,
  expires_at: null,
}))

/** 메뉴 마디 ⑨ 장소(지도 없이 마커로만 보인다) */
export const DEMO_MENU_POIS = d.intro.menu.pois.map((poi) => ({
  id: poi.id,
  name: poi.name,
  latitude: 0,
  longitude: 0,
  availableDrops: DEMO_MENU_DROPS.length,
  distance_meters: poi.distance,
  available_drops_count: DEMO_MENU_DROPS.length,
  in_drop_range: true,
  poi_tier: 1,
}))

/**
 * 시나리오 D 마디 ⑬~⑯ 데모 (티켓 20261130_1926). 실제 계정·장소 데이터가 아니고 DB·Strava·지도를 부르지 않는다.
 */
/** ⑬ 홈 피드 카드. 해석 함수가 색을 정한다(같은 입력은 늘 같은 색). 사진 없이 색 면 박스만 쓴다 */
export const DEMO_FEED_CARD: FeedCardView = {
  resource: 'mission',
  title: d.intro.scenarioD.feedTitle,
  feedType: 'text_box',
  imageUrl: null,
  look: resolveFeedLook({
    card: { id: 'intro-food-truck', feed_type: 'text_box' },
    feedType: 'text_box',
    valueSource: null,
    now: new Date('2026-11-30T12:00:00+09:00'),
  }),
}

/** ⑮ 챕터 게이지: 소식이 «미션 완료»가 된 뒤 가득 찬 모습 → 챕터 2 */
export const DEMO_CHAPTER_FULL = { ...DEMO_CHAPTER, filled: DEMO_CHAPTER.required } as const
export const DEMO_CHAPTER_NEXT = { ...DEMO_CHAPTER, chapterNo: 2, filled: DEMO_CHAPTER.required, required: 2000 } as const

/** ⑭ 획득 캐러셀: 가운데 «광화문광장» 체크인 배지, 좌우는 흐린 이웃 카드 */
export const DEMO_CHECKIN_REVEAL_ITEMS: BadgeRevealItem[] = [
  DEMO_REVEAL_ITEMS[0],
  {
    id: d.intro.scenarioD.checkinBadge.id,
    name: d.intro.scenarioD.checkinBadge.name,
    description: d.intro.scenarioD.checkinBadge.description,
    imageUrl: DEMO_SLOT_IMAGES[1],
    rarity: 'common',
  },
  DEMO_REVEAL_ITEMS[2],
]
export const DEMO_CHECKIN_REVEAL_CENTER = 1

/** ⑮ 푸드트럭 한정 아이템 배지(그림은 기존 로컬 6장 중 하나) */
export const DEMO_LIMITED_BADGE = {
  name: d.intro.scenarioD.limitedBadge.name,
  imageUrl: DEMO_SLOT_IMAGES[2],
  rarity: 'epic',
} as const

/**
 * 시나리오 B 마디 ⑰~⑳ 데모 (티켓 20261130_2217). 실제 계정·장소 데이터가 아니고 DB·Strava·지도를 부르지 않는다.
 */
/** 조각 9개: 컬렉션 칸 순서. 그림은 메뉴 데모 배지 그림을 재사용한다 */
export const DEMO_PIECES = d.intro.scenarioB.pieces.map((name, i) => ({
  id: `piece-${i}`,
  name,
  imageUrl: DEMO_MENU_BADGES[i].imageUrl,
  rarity: 'rare' as const,
}))

/** ⑰ 지도 핀 9곳(판 좌표, 왼쪽에서 오른쪽 순). 격자가 아니게 흩고, 이름표는 위·아래로 엇갈린다(side). place는 ko.ts places 번호 */
export const DEMO_MAP_PINS = [
  { place: 2, x: 140, y: 230, side: 'below' },
  { place: 4, x: 340, y: 490, side: 'above' },
  { place: 8, x: 560, y: 260, side: 'below' },
  { place: 0, x: 760, y: 450, side: 'above' },
  { place: 1, x: 990, y: 215, side: 'below' },
  { place: 3, x: 1190, y: 505, side: 'above' },
  { place: 5, x: 1410, y: 245, side: 'below' },
  { place: 6, x: 1620, y: 470, side: 'above' },
  { place: 7, x: 1840, y: 280, side: 'below' },
] as const

/** ⑲ 컬렉션을 완성한 뒤 챕터 게이지: 채움이 오른다 */
export const DEMO_CHAPTER_RISEN = { ...DEMO_CHAPTER, filled: 700 } as const
