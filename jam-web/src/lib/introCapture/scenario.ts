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
import { pickTextFreeImage, type ExportedBadge, type IntroContent } from './content'
import type { BadgeRarity } from '@/types/database'

export const SCENARIO_MISSION_ID = 'intro-capture-food-truck'
export const SCENARIO_BRAND_NAME = '파트너 브랜드'
/** 시나리오 D 장소: 프로덕션에 있는 체크인 장소(지하철역)와 그 체크인 배지 */
export const SCENARIO_FOOD_PLACE = '광화문역'
export const SCENARIO_FEED_TITLE = `푸드트럭이 떴다! 이번 주는 ${SCENARIO_FOOD_PLACE}`

/** 시나리오 B 컬렉션 «무명을 쫓는 야식가들»(RARE 9칸)과 시나리오 D 한정 아이템 컬렉션 «시장 골목의 전설» */
export const SCENARIO_COLLECTION_BOOK_ID = '7ecbc840-6167-03a3-95b7-acca945951b1'
export const SCENARIO_LIMITED_BOOK_ID = '91696f3a-beb7-66f3-03c0-9398596ad56e'

const DAY_MS = 86_400_000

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
