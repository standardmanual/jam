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
import { pickTextFreeImage, type IntroContent } from './content'

export const SCENARIO_MISSION_ID = 'intro-capture-food-truck'
export const SCENARIO_BRAND_NAME = '파트너 브랜드'
export const SCENARIO_FEED_TITLE = '푸드트럭이 떴다! 이번 주는 광화문광장'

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
    description: `${SCENARIO_BRAND_NAME} 푸드트럭이 광화문광장에 모여요. 이번 주에 네 번 만나 보세요.`,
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
