/**
 * /intro 캡처용 시나리오 덧붙임 (티켓 20261130_2329 C-1)
 *
 * 내보낸 컨텐츠 위에 덧붙이는 예시는 «푸드트럭 네 번 만나기» 미션과 «푸드트럭이 떴다!» 홈 피드 카드뿐이다.
 * 보상은 포인트만이다(사용자 결정 2026-12-01 «레드 배경 카드는 없도록해» — 배지 보상 행은 레드 면이라 두지 않는다).
 * 홈 피드 카드는 실제 «미션 소개»(mission_spotlight) 카드처럼 지역 칩 없이 표지·제목·설명만 둔다.
 * DB에 넣지 않는다. 브랜드 이름은 쓰지 않는다(«파트너 브랜드»).
 */
import type { MissionRow } from '@/types/database'
import type { TodayCardWithHref } from '@/lib/today/cards'
import { pickTextFreeImage, type ExportedBadge, type ExportedTodayCard, type IntroContent } from './content'
import type { BadgeRarity } from '@/types/database'

export const SCENARIO_MISSION_ID = 'intro-capture-food-truck'
export const SCENARIO_BRAND_NAME = '파트너 브랜드'
/** 시나리오 D 장소: 프로덕션에 있는 체크인 장소(지하철역)와 그 체크인 배지 */
export const SCENARIO_FOOD_PLACE = '광화문역'
export const SCENARIO_FEED_TITLE = `푸드트럭이 떴다! 이번 주는 ${SCENARIO_FOOD_PLACE}`

/** 시나리오 B 컬렉션 «무명을 쫓는 야식가들»(RARE 9칸)과 시나리오 D 한정 아이템 컬렉션 «시장 골목의 전설» */
export const SCENARIO_COLLECTION_BOOK_ID = '7ecbc840-6167-03a3-95b7-acca945951b1'
export const SCENARIO_LIMITED_BOOK_ID = '91696f3a-beb7-66f3-03c0-9398596ad56e'

/**
 * 시나리오 C(티켓 20261201_1042): 프로덕션의 실제 레시피 «녹음 부스의 셔터 소리»(칸 5개, 보상 «반셔터 간판»·50포인트)와 재료 컬렉션 «삼십 초의 소리».
 * 장소는 실제 체크인 장소 «합정역»·«홍대입구역»이고 순서는 `d.intro.scenarioC.places`와 같다. 재료·보상 배지는 이름·그림·등급이 한 행에서 나온다.
 */
export const SCENARIO_C_RECIPE_ID = '6048cb5c-43e4-47e7-8e1a-a90dbd47bb58'
export const SCENARIO_C_BOOK_ID = '46557b9f-ebf9-58f6-33a7-47067847ced1'
export const SCENARIO_C_POI_IDS = ['61f21513-81c9-4cd6-beda-8b5a443371a3', 'b0dec543-bca4-44ee-aa91-4d00e9f6422f'] as const

/**
 * 시나리오 A(티켓 20261201_1256): 프로덕션의 실제 미션 «드랍하고, 픽업하고, 이어가기», 실제 체크인 장소 «남산»·«북악산»(순서는 `d.intro.scenarioA.places`와 같다),
 * 이어지는 아이템 «종이 버스표» RARE(컬렉션 «행운의 잡동사니»). 이름·그림·등급은 한 행에서 나온다.
 */
export const SCENARIO_A_MISSION_ID = 'e66f802f-dd8c-4d4f-97f2-3cd1cec2a3cf'
export const SCENARIO_A_POI_IDS = ['fa4c2e26-0179-4b3d-a1e3-4c46c91af5f5', 'f4048d0d-5980-4b65-9b68-4b67809d0a67'] as const
export const SCENARIO_A_BADGE_ID = 'f7c3c7b2-8fb6-48fc-900c-78c68b241238'
export const SCENARIO_A_BOOK_ID = 'af74bb10-30c7-603d-c6f9-cf7f95533f58'
/** 데모 일련번호 prefix(실제 시트 형식은 4자리 prefix + 6자리 숫자). 실제 개체의 값이 아니다 */
export const SCENARIO_A_SERIAL_PREFIX = 'JAMR'

/**
 * 오픈 마디 ②(티켓 20261201_1443): 투데이에 놓는 실제 홈 피드 카드 «이번 시즌 최대 400P 미션»(`mission_spotlight`, 표지 없는 텍스트 박스)의 행 id.
 * 시나리오 D의 푸드트럭 카드는 오픈 시점보다 뒤라 쓰지 않는다. 이 행이 내보낸 컨텐츠에 없으면 `pickOpenFeedCard`가 같은 기준으로 다른 행을 고른다.
 */
export const OPEN_FEED_CARD_ID = '77c2299d-6627-4c9c-b296-d64f1fa31514'
/** 오픈 ② 획득 카드 3장: 실제 아이템 배지 행의 컬렉션·등급(이름은 `d.intro.open.revealBadgeNames` 순서). Rare·Epic을 섞고 Mystic은 쓰지 않는다 */
export const OPEN_REVEAL_PICKS = [
  { bookId: SCENARIO_COLLECTION_BOOK_ID, rarities: ['rare'] },
  { bookId: SCENARIO_COLLECTION_BOOK_ID, rarities: ['epic'] },
  { bookId: SCENARIO_C_BOOK_ID, rarities: ['rare'] },
] as const satisfies ReadonlyArray<{ bookId: string; rarities: readonly BadgeRarity[] }>
/** 오픈 ② 마지막 JAM 카드의 숫자(데모 값) */
export const OPEN_REVEAL_JAM = 138

/**
 * 철학 마디 ④(티켓 20261201_1446) 친구 활동 피드의 «배지 획득» 두 행: 프로덕션의 실제 액티비티 배지 행(Rare «반쪽 두부 고개», Epic «주말 장거리»). 이름·그림·등급은 행 하나에서 나온다.
 * id 행이 내보낸 컨텐츠에 없으면 `pickFeedBadge`가 같은 등급의 첫 액티비티 배지 행으로 바꾼다(그래도 한 행에서 나온다).
 */
export const FEED_BADGE_IDS = { rare: '6339242e-ed06-43e9-8884-d8e7ab9004a0', epic: 'bda5228e-2fff-4138-b724-af0fb78a9ff2' } as const

/** 피드 «배지 획득» 행의 배지: id 행 → 같은 등급의 그림 있는 첫 액티비티 배지 → null. Mystic은 후보가 될 수 없다 */
export function pickFeedBadge(content: IntroContent, rarity: 'rare' | 'epic'): ExportedBadge | null {
  const usable = (b: ExportedBadge) => b.type === 'activity' && b.rarity === rarity && Boolean(b.image_url)
  const byId = content.badges.find((b) => b.id === FEED_BADGE_IDS[rarity])
  if (byId && usable(byId)) return byId
  return (
    content.badges
      .filter(usable)
      .sort((a, b) => a.sort_order - b.sort_order || a.id.localeCompare(b.id))[0] ?? null
  )
}

const DAY_MS = 86_400_000

/** 카드 글에 들어가면 오픈에서 쓰지 않는 단어(고정 용어 «받다»·«줍다», 레드 면 «Mystic») */
const OPEN_FEED_BANNED = /받|줍|mystic|미스틱/i

/**
 * 오픈 투데이의 홈 피드 카드 행: 먼저 `OPEN_FEED_CARD_ID`, 없으면 표지 이미지 없이 글자만 있는 `mission_spotlight`·`badge_spotlight` 텍스트 박스 가운데
 * 금지 단어가 없는 첫 행. 없으면 null이고 투데이는 카드 없이 그려진다(가짜 카드를 만들지 않는다).
 */
export function pickOpenFeedCard(content: IntroContent): ExportedTodayCard | null {
  const clean = (c: ExportedTodayCard) => !OPEN_FEED_BANNED.test(`${c.title} ${c.subtitle ?? ''} ${c.description ?? ''}`)
  const byId = content.todayCards.find((c) => c.id === OPEN_FEED_CARD_ID)
  if (byId && clean(byId)) return byId
  return (
    content.todayCards.find(
      (c) => c.feed_type === 'text_box' && !c.cover_image_url && (c.template_type === 'mission_spotlight' || c.template_type === 'badge_spotlight') && clean(c),
    ) ?? null
  )
}

/** 내보낸 홈 피드 카드 행으로 실제 카드(`TodayCardStack`)가 받는 값을 만든다. 행에 없는 모양 값(상자 색 등)은 기본이고, 미션 연결·표지는 두지 않는다 */
export function buildOpenFeedCard(row: ExportedTodayCard, now: Date = new Date()): TodayCardWithHref {
  const { startsAt, endsAt } = scenarioPeriod(now)
  return {
    id: row.id,
    template_type: row.template_type,
    layout_type: 'large_thumbnail',
    title: row.title,
    subtitle: row.subtitle,
    cover_image_url: null,
    badge_ids: [],
    mission_id: null,
    item_book_id: null,
    region_label: row.region_label,
    body_markdown: null,
    target_href: null,
    exposure_tags: [],
    starts_at: startsAt,
    ends_at: endsAt,
    sort_order: 0,
    is_active: true,
    created_at: startsAt,
    created_by: null,
    ranking_mode_id: null,
    content_type_id: null,
    image_source: null,
    description: row.description,
    feed_type: 'text_box',
    feed_seed: 7,
    resolved_href: '/missions',
    resolved_badges: [],
    resolved_ranking: null,
    resolved_mission: null,
    resolved_collection: null,
    resolved_recipe: null,
  } as TodayCardWithHref
}

/**
 * 미션 화면은 «지금 진행 중인지»를 실제 시각으로 판정하므로 기간은 기준 시각(`now`, 기본 지금)에서 상대로 잡는다: 어제 시작해 엿새 뒤 끝난다.
 */
function scenarioPeriod(now: Date) {
  return {
    startsAt: new Date(now.getTime() - DAY_MS).toISOString(),
    endsAt: new Date(now.getTime() + 6 * DAY_MS).toISOString(),
  }
}

export function buildScenarioMission(content: IntroContent, now: Date = new Date()): MissionRow {
  const { startsAt: SCENARIO_NOW, endsAt: SCENARIO_ENDS_AT } = scenarioPeriod(now)
  return {
    id: SCENARIO_MISSION_ID,
    title: '푸드트럭 네 번 만나기',
    description: `${SCENARIO_BRAND_NAME} 푸드트럭이 ${SCENARIO_FOOD_PLACE}에 모여요. 이번 주에 네 번 만나 보세요.`,
    mission_type: 'activity_count',
    condition_json: { count: 4 },
    condition_text: '푸드트럭을 네 번 만나요',
    reward_type: null,
    reward_id: null,
    reward_points: 300,
    reward_badge_ids: [],
    status_display_type: 'achievement',
    visible_rank_count: null,
    starts_at: SCENARIO_NOW,
    ends_at: SCENARIO_ENDS_AT,
    max_completions: null,
    image_url: pickTextFreeImage(content),
    gated_badge_id: null,
    gate_axis: null,
    gate_stage: null,
    visibility_rule_json: null,
    exposure_mode: 'start_date',
    exposure_at: null,
    created_at: SCENARIO_NOW,
    image_source: null,
  }
}

export function buildScenarioFeedCard(mission: MissionRow): TodayCardWithHref {
  return {
    id: 'intro-capture-feed-food-truck',
    template_type: 'mission_spotlight',
    layout_type: 'large_thumbnail',
    title: SCENARIO_FEED_TITLE,
    subtitle: null,
    cover_image_url: mission.image_url,
    badge_ids: [],
    mission_id: mission.id,
    item_book_id: null,
    region_label: null,
    body_markdown: null,
    target_href: null,
    exposure_tags: [],
    starts_at: mission.starts_at,
    ends_at: mission.ends_at as string,
    sort_order: 0,
    is_active: true,
    created_at: mission.starts_at,
    created_by: null,
    ranking_mode_id: null,
    content_type_id: null,
    image_source: null,
    description: '푸드트럭을 네 번 만나면 300P를 획득해요.',
    feed_type: 'hero_box',
    feed_seed: 7,
    resolved_href: `/missions/${mission.id}`,
    resolved_badges: [],
    resolved_ranking: null,
    resolved_mission: {
      starts_at: mission.starts_at,
      ends_at: mission.ends_at,
      reward_points: mission.reward_points,
      reward_badge_count: 0,
      image_url: mission.image_url,
      condition_json: { count: 4 },
    },
    resolved_collection: null,
    resolved_recipe: null,
  } as TodayCardWithHref
}

/**
 * 컬렉션(item_book_id)·이름·등급으로 실제 아이템 배지 행을 찾는다. 같은 이름이 등급·컬렉션마다 따로 있어 셋이 모두 맞아야 한다.
 * 그림이 있는 행만, 앞선 등급이 우선이다. 없으면 null이고 «Mystic»은 후보가 될 수 없다.
 */
export function findItemBadge(content: IntroContent, bookId: string, name: string, rarities: readonly BadgeRarity[] = ['rare', 'epic']): ExportedBadge | null {
  for (const rarity of rarities) {
    if (rarity === 'mystic') continue
    const hit = content.badges.find((b) => b.item_book_id === bookId && b.name === name && b.rarity === rarity && b.image_url)
    if (hit) return hit
  }
  return null
}

/** 장소의 체크인 배지 행: 장소의 `linked_badge_id`가 우선이고, 없으면 같은 이름의 체크인 배지다. 이름·그림은 같은 행에서 나온다 */
export function findCheckinBadgeForPlace(content: IntroContent, placeName: string): ExportedBadge | null {
  const poi = content.pois.find((p) => p.name === placeName)
  const usable = (b: ExportedBadge | undefined) => (b && b.image_url && b.rarity !== 'mystic' ? b : null)
  const linked = poi?.linked_badge_id ? usable(content.badges.find((b) => b.id === poi.linked_badge_id)) : null
  return linked ?? usable(content.badges.find((b) => b.type === 'checkin' && b.name === placeName))
}
