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
}

export interface IntroContent {
  exportedAt: string | null
  badges: ExportedBadge[]
  pois: ExportedPoi[]
  tribes: ExportedTribe[]
  missions: ExportedMission[]
  todayCards: ExportedTodayCard[]
}

export const introContent = raw as IntroContent

/** 시나리오 미션에 배정할 이미지 한 장: 미션 대표 → 홈 피드 커버 → 배지 그림 순. 없으면 null */
export function pickContentImage(content: IntroContent): string | null {
  return (
    content.missions.find((m) => m.image_url)?.image_url ??
    content.todayCards.find((c) => c.cover_image_url)?.cover_image_url ??
    content.badges.find((b) => b.image_url)?.image_url ??
    null
  )
}

/** 등급이 있고 그림이 있는 배지 최대 `count`개(보상 카드용) */
export function pickRewardBadges(content: IntroContent, count = 2) {
  return content.badges
    .filter((b): b is ExportedBadge & { rarity: BadgeRarity } => b.rarity !== null && !!b.image_url)
    .slice(0, count)
    .map((b) => ({ id: b.id, name: b.name, image_url: b.image_url, rarity: b.rarity }))
}
