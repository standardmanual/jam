/**
 * /intro 캡처용 내보낸 컨텐츠(`content.json`, `scripts/intro-capture/export-content.mjs`가 만든다)의 타입과 읽기 (티켓 20261130_2329 C-1)
 *
 * 컨텐츠 데이터만 있다. 유저 이름·사진·기록은 없다(데모 값은 `demoUser.ts`).
 * 내보내기 전에는 모든 목록이 비어 있고, 조립 함수들은 비어 있어도 던지지 않는다.
 */
import raw from './content.json'
import type { BadgeRarity } from '@/types/database'

export interface ExportedBadge {
  id: string
  name: string
  type: string
  rarity: BadgeRarity | null
  level: number | null
  family_key: string | null
  image_url: string | null
  sort_order: number
  /** 아이템 배지가 속한 컬렉션. 내보내기를 다시 돌리기 전 content.json에는 없을 수 있다 */
  item_book_id?: string | null
}

export interface ExportedMission {
  id: string
  title: string
  description: string | null
  mission_type: string
  condition_json: Record<string, unknown> | null
  reward_points: number | null
  reward_badge_ids: string[] | null
  image_url: string | null
  starts_at: string
  ends_at: string | null
}

export interface ExportedTodayCard {
  id: string
  template_type: string
  feed_type: string | null
  title: string
  subtitle: string | null
  description: string | null
  cover_image_url: string | null
  region_label: string | null
}

export interface ExportedTribe {
  id: string
  name: string
  name_en: string | null
  tagline: string | null
  image_url: string | null
  sort_order: number
}

export interface ExportedPoi {
  id: string
  name: string
  latitude: number
  longitude: number
  category: string
  /** 장소에 연결된 체크인 배지. 내보내기를 다시 돌리기 전 content.json에는 없을 수 있다 */
  linked_badge_id?: string | null
}

/** 컬렉션(아이템북) 표지. 읽기 전용 컨텐츠이고 유저 정보는 없다(티켓 20261201_0030 재작업) */
export interface ExportedItemBook {
  id: string
  name: string
  image_url: string | null
  /** 표지 설정(`item_books.cover_params`). 티켓색은 `bgHex`로 정한다. 내보내기를 다시 돌리기 전 content.json에는 없을 수 있다 */
  cover_params?: { bgHex?: string } | null
}

/** 시나리오 C 레시피 한 행(`combination_recipes`, 화면에 필요한 열만). 내보내기를 다시 돌리기 전 content.json에는 없을 수 있다 */
export interface ExportedRecipe {
  id: string
  name: string | null
  reward_points: number
  reward_badge_ids: string[]
  grade_mode: string | null
  description: string | null
}

/** 레시피 칸 한 행(`combination_recipe_slots`). 칸마다 허용된 배지 id(같은 아이템의 등급별 행)가 들어 있다 */
export interface ExportedRecipeSlot {
  id: string
  recipe_id: string
  slot_order: number
  badge_type: string
  allowed_badge_ids: string[]
}

/** 시나리오 A 미션 한 행(`missions`, 상세 화면에 필요한 열만). 내보내기를 다시 돌리기 전 content.json에는 없을 수 있다 */
export interface ExportedMissionDetail extends ExportedMission {
  condition_text: string | null
  status_display_type: string | null
}

/** 미션 달성 조건 라벨 한 행(`badge_metric_labels`). 조건 불릿을 만들 때 쓴다 */
export interface ExportedMetricLabel {
  metric_key: string
  label_ko: string
  unit_ko: string | null
}

export interface IntroContent {
  exportedAt: string | null
  /** 시나리오 A 미션 상세용 행과 그 조건 라벨. 내보내기를 다시 돌리기 전 content.json에는 없을 수 있다 */
  missionDetails?: ExportedMissionDetail[]
  metricLabels?: ExportedMetricLabel[]
  /** 시나리오 C 레시피와 칸. 내보내기를 다시 돌리기 전 content.json에는 없을 수 있다 */
  recipes?: ExportedRecipe[]
  recipeSlots?: ExportedRecipeSlot[]
  /** 내보내기를 다시 돌리기 전 content.json에는 없을 수 있다 */
  itemBooks?: ExportedItemBook[]
  badges: ExportedBadge[]
  pois: ExportedPoi[]
  tribes: ExportedTribe[]
  missions: ExportedMission[]
  todayCards: ExportedTodayCard[]
}

export const introContent = raw as IntroContent

/**
 * 글자가 없는 표지로 눈으로 확인한 컨텐츠 이미지(내보낸 홈 피드 카드 표지의 파일 id, 티켓 20261130_2329 재작업).
 * 앞선 것이 우선이다. 첫째는 파랑·보라 그라데이션, 둘째는 초록 곡선이다(레드 면 이미지는 쓰지 않는다).
 */
export const TEXT_FREE_IMAGE_IDS = ['909a1d32-461b-4b7d-ba83-3cb9ab203cee', 'ee3b5bed-aa07-48eb-b354-af501ba59770'] as const

/** 시나리오 미션 표지: 글자 없는 컨텐츠 이미지(`TEXT_FREE_IMAGE_IDS`) 중 내보낸 컨텐츠에 있는 첫 장. 없으면 null */
export function pickTextFreeImage(content: IntroContent): string | null {
  for (const id of TEXT_FREE_IMAGE_IDS) {
    const url = content.todayCards.find((c) => c.cover_image_url?.includes(id))?.cover_image_url
    if (url) return url
  }
  return null
}

/** 글자 없는 컨텐츠 이미지 전부(내보낸 컨텐츠에 있는 것만, `TEXT_FREE_IMAGE_IDS` 순서). 미션 목록 표지를 고를 때 쓴다 */
export function pickTextFreeImages(content: IntroContent): string[] {
  const urls: string[] = []
  for (const id of TEXT_FREE_IMAGE_IDS) {
    const url = content.todayCards.find((c) => c.cover_image_url?.includes(id))?.cover_image_url
    if (url) urls.push(url)
  }
  return urls
}
