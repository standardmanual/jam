/**
 * /intro 캡처 화면별 props 조립 (티켓 20261130_2329 C-1)
 *
 * 서버 페이지(`(main)/page.tsx`, `(main)/missions/[id]/page.tsx`)가 DB를 읽어 화면 컴포넌트에 넘기던 props를
 * 내보낸 컨텐츠·시나리오·데모 유저 값으로 만든다. 값만 받는 순수 함수다.
 */
import type { ComponentProps } from 'react'
import type ChapterGaugeSection from '@/components/chapter/ChapterGaugeSection'
import type TodayStatusStrip from '@/app/(main)/TodayStatusStrip'
import type TodayCardStack from '@/app/(main)/TodayCardStack'
import type MissionDetailClient from '@/app/(main)/missions/[id]/MissionDetailClient'
import type BadgesClient from '@/app/(main)/badges/BadgesClient'
import type MissionsListClient from '@/app/(main)/missions/MissionsListClient'
import type ProfileClient from '@/app/(main)/profile/ProfileClient'
import type { InventoryGridItem } from '@/components/inventory/InventoryGrid'
import type { BadgeRow, MissionRow, UserActivityBadgeRow } from '@/types/database'
import type { IntroContent } from './content'
import {
  buildDemoChapter,
  DEMO_DISPLAY_NAME,
  DEMO_FOLLOWER_COUNT,
  DEMO_FOLLOWING_COUNT,
  DEMO_INVENTORY_MAX_SLOTS,
  DEMO_INVENTORY_USED,
  DEMO_LEFT_STATUS,
  DEMO_PROFILE,
  DEMO_PROFILE_CHAPTER_NO,
  DEMO_RIGHT_STATUS,
} from './demoUser'
import { buildScenarioFeedCard, buildScenarioMission } from './scenario'

export interface TodayScreenProps {
  displayName: string
  chapter: ComponentProps<typeof ChapterGaugeSection>['chapter']
  status: ComponentProps<typeof TodayStatusStrip>
  cards: ComponentProps<typeof TodayCardStack>['cards']
}

export function buildTodayProps(content: IntroContent): TodayScreenProps {
  const mission = buildScenarioMission(content)
  return {
    displayName: DEMO_DISPLAY_NAME,
    chapter: buildDemoChapter(content.tribes[0]?.name ?? null),
    status: { left: DEMO_LEFT_STATUS, right: DEMO_RIGHT_STATUS },
    cards: [buildScenarioFeedCard(mission)],
  }
}

export function buildMissionProps(content: IntroContent): ComponentProps<typeof MissionDetailClient> {
  return {
    mission: buildScenarioMission(content),
    conditionBullets: null,
    isParticipating: false,
    isCompleted: false,
    progressValue: 0,
    rewardBadges: [],
    lockedRewardRarities: [],
    pendingRewards: [],
    nightNotice: false,
    locked: false,
  }
}

// ── 메뉴 캡처 화면(티켓 20261201_0030 C-2) ──────────────────────────────────────
// 서버 페이지가 DB를 읽어 넘기던 props를 내보낸 컨텐츠와 데모 값으로 만든다. 레드 면(«Mystic» 등급·배지 보상 행)은 피한다.

const DAY_MS = 86_400_000
const notMystic = <T extends { rarity: string | null }>(b: T) => b.rarity !== 'mystic'

export type BadgesScreenProps = ComponentProps<typeof BadgesClient>

/** 배지 화면: 액티비티·체크인 탭은 획득한 배지, 컬렉션 탭은 컨텐츠 내보내기에 아이템북이 없어 빈 상태다 */
export function buildBadgesProps(content: IntroContent, now: Date = new Date()): BadgesScreenProps {
  const earnedAt = new Date(now.getTime() - DAY_MS).toISOString()
  const activity = content.badges.filter((b) => b.type === 'activity' && notMystic(b)).slice(0, 8)
  const checkin = content.badges.filter((b) => b.type === 'checkin' && notMystic(b)).slice(0, 8)
  const categories = [
    { category: 'mountain', categoryLabel: '산' },
    { category: 'train_subway', categoryLabel: '기차/지하철' },
  ]
  return {
    badges: activity.map((b) => ({
      badge: b as unknown as BadgeRow,
      earned: { id: `demo-earn-${b.id}`, badge_id: b.id, earned_at: earnedAt } as unknown as UserActivityBadgeRow,
    })),
    itemBooks: [],
    itemBookProgress: [],
    checkinBadges: checkin.map((b, i) => ({
      badge: b as unknown as BadgeRow,
      ...categories[i % categories.length],
      earnCount: 1 + (i % 3),
      latestEarnedAt: earnedAt,
    })),
  }
}

export type MissionsListScreenProps = ComponentProps<typeof MissionsListClient>

/** 미션 목록: 진행 중 미션만(시나리오 미션 + 배지 보상이 없는 내보낸 미션). 참가·완료 표시는 없다 */
export function buildMissionsListProps(content: IntroContent, now: Date = new Date()): MissionsListScreenProps {
  const startsAt = new Date(now.getTime() - DAY_MS).toISOString()
  const endsAt = new Date(now.getTime() + 6 * DAY_MS).toISOString()
  const scenario = buildScenarioMission(content, now)
  const exported: MissionRow[] = content.missions
    .filter((m) => (m.reward_badge_ids ?? []).length === 0)
    .slice(0, 5)
    .map((m) => ({
      ...scenario,
      id: m.id,
      title: m.title,
      description: m.description,
      mission_type: m.mission_type as MissionRow['mission_type'],
      condition_json: (m.condition_json ?? {}) as MissionRow['condition_json'],
      condition_text: null,
      reward_points: m.reward_points,
      reward_badge_ids: [],
      image_url: m.image_url,
      starts_at: startsAt,
      ends_at: endsAt,
    }))
  const item = (m: MissionRow): MissionsListScreenProps['ongoing'][number] => ({
    ...m,
    joined: false,
    done: false,
    completedAt: null,
    locked: false,
    requiredBadge: null,
    lockedRewardRarities: [],
  })
  return { ongoing: [scenario, ...exported].map(item), ended: [], rewardBadgeNames: {} }
}

export interface InventoryScreenProps {
  items: InventoryGridItem[]
  usedSlots: number
  maxSlots: number
}

/** 인벤토리: 데모 칸 8개가 찬 상태. extra를 1로 주면 빈 칸 하나가 채워져 «n/n»이 1 오른다 */
export function buildInventoryProps(content: IntroContent, extra = 0, now: Date = new Date()): InventoryScreenProps {
  const count = DEMO_INVENTORY_USED + extra
  const pool = content.badges.filter((b) => b.type === 'item' && b.image_url && notMystic(b))
  const items: InventoryGridItem[] = Array.from({ length: Math.min(count, pool.length) }, (_, i) => ({
    id: `demo-item-${i}`,
    badgeName: pool[i].name,
    badgeImageUrl: pool[i].image_url,
    badgeRarity: pool[i].rarity,
    expiresAt: new Date(now.getTime() + 30 * DAY_MS).toISOString(),
  }))
  return { items, usedSlots: items.length, maxSlots: DEMO_INVENTORY_MAX_SLOTS }
}

export type ProfileScreenProps = ComponentProps<typeof ProfileClient>

/** 프로필: 다른 유저 프로필 화면(«트라이브 · 챕터 N» 줄이 있다). 실제 유저가 아닌 데모 값이다 */
export function buildProfileProps(content: IntroContent): ProfileScreenProps {
  return {
    profile: DEMO_PROFILE,
    feedItems: [],
    isOwnProfile: false,
    isFollowing: false,
    targetUserId: 'demo-user',
    followerCount: DEMO_FOLLOWER_COUNT,
    followingCount: DEMO_FOLLOWING_COUNT,
    username: DEMO_PROFILE.username,
    currentUserId: 'demo-viewer',
    pointBalance: null,
    publicChapter: { tribeName: content.tribes[0]?.name ?? null, chapterNo: DEMO_PROFILE_CHAPTER_NO },
  }
}
