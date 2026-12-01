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
import type NotificationsClient from '@/app/(main)/notifications/NotificationsClient'
import type { BadgeSlot } from '@/app/(main)/collections/[id]/SlotGrid'
import type { PickupDrop } from '@/app/(main)/drops/BadgeDetailSheet'
import type { RevealBadge } from '@/components/BadgeRevealOverlay'
import type { InventoryGridItem } from '@/components/inventory/InventoryGrid'
import type CombineClient from '@/app/(main)/combine/CombineClient'
import type { TribeOption } from '@/app/(onboarding)/onboarding/TribeStep'
import type { NotificationView } from '@/lib/notifications/message'
import type { NearbyPoi } from '@/types/drops'
import type { ActivityFeedRow, BadgeRarity, BadgeRow, ItemBookRow, MissionRow, UserActivityBadgeRow } from '@/types/database'
import { pickTextFreeImages, type IntroContent } from './content'
import { DEMO_DROPPER_NAMES } from './apiFixtures'
import {
  buildDemoChapter,
  DEMO_CHAPTER_NO,
  DEMO_CHAPTER_REQUIRED_JAM,
  DEMO_DISPLAY_NAME,
  DEMO_FOLLOWER_COUNT,
  DEMO_FOLLOWING_COUNT,
  DEMO_INVENTORY_MAX_SLOTS,
  DEMO_INVENTORY_USED,
  DEMO_LEFT_STATUS,
  DEMO_PROFILE,
  DEMO_PROFILE_BADGE_COUNT,
  DEMO_PROFILE_CHAPTER_NO,
  DEMO_RIGHT_STATUS,
  OPEN_LEFT_STATUS,
  OPEN_RIGHT_STATUS,
  STRAVA_LEFT_STATUS,
} from './demoUser'
import { buildOpenFeedCard, buildScenarioFeedCard, buildScenarioMission, findCheckinBadgeForPlace, findItemBadge, OPEN_REVEAL_PICKS, pickFeedBadge, pickOpenFeedCard, SCENARIO_A_BOOK_ID, SCENARIO_A_MISSION_ID, SCENARIO_A_POI_IDS, SCENARIO_A_SERIAL_PREFIX, SCENARIO_C_RECIPE_ID, SCENARIO_COLLECTION_BOOK_ID } from './scenario'
import { buildConditionBullets, conditionBulletKeys } from '@/lib/missions/conditionBullets'
import { d } from '@/lib/i18n'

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

/**
 * 오픈 마디 ②의 투데이(티켓 20261201_1443). 시나리오 D의 푸드트럭 카드가 아니라 내보낸 홈 피드 카드 한 장(`pickOpenFeedCard`)을 둔다.
 * 상태 띠도 푸드트럭 미션이 아니라 신규 유저 안내다. 고른 행이 없으면 카드 없이 인사·챕터 게이지·상태 띠만 그린다.
 */
export function buildOpenTodayProps(content: IntroContent): TodayScreenProps {
  const row = pickOpenFeedCard(content)
  return { ...buildTodayProps(content), status: { left: OPEN_LEFT_STATUS, right: OPEN_RIGHT_STATUS }, cards: row ? [buildOpenFeedCard(row)] : [] }
}

/**
 * 오픈 마디 ②의 획득 연출 배지 카드 3장(티켓 20261201_1443). 이름·그림·등급은 배지 한 행에서 나오고, 설명만 시나리오 문구다.
 * 행을 못 찾으면 다른 배지의 그림을 끌어오지 않고 이름만 둔다(`buildRevealItems`와 같다).
 */
export function buildOpenRevealItems(content: IntroContent): RevealBadge[] {
  const names = d.intro.open.revealBadgeNames
  return OPEN_REVEAL_PICKS.map((pick, i) => {
    const [item] = buildRevealItems(content, names[i], d.intro.open.revealDescription, { bookId: pick.bookId, name: names[i], rarities: pick.rarities })
    // 행을 못 찾은 장의 대체 id가 겹치면 캐러셀이 같은 카드로 합치므로 장마다 따로 둔다
    return item.id === 'demo-checkin-badge' ? { ...item, id: `demo-open-badge-${i}` } : item
  })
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

const DEMO_BOOK_COUNT = 6
/** 컬렉션 카드 진행 값(가공): 모은 수/전체 수, 장착한 등급(Mystic 제외), 넣을 수 있는 배지 닷 */
const DEMO_BOOK_PROGRESS: Array<{ owned: number; total: number; rarities: BadgeRarity[]; hasSlottable: boolean }> = [
  { owned: 7, total: 12, rarities: ['rare', 'epic'], hasSlottable: true },
  { owned: 3, total: 10, rarities: ['rare'], hasSlottable: false },
  { owned: 9, total: 16, rarities: ['rare', 'epic'], hasSlottable: false },
  { owned: 2, total: 8, rarities: ['epic'], hasSlottable: true },
  { owned: 5, total: 12, rarities: ['rare'], hasSlottable: false },
  { owned: 4, total: 9, rarities: ['rare', 'epic'], hasSlottable: false },
]

/** 배지 화면: 액티비티·체크인 탭은 획득한 배지, 컬렉션 탭은 내보낸 컬렉션 표지와 가공한 진행 값(진행 중, 완성 없음)이다 */
export function buildBadgesProps(content: IntroContent, now: Date = new Date()): BadgesScreenProps {
  const earnedAt = new Date(now.getTime() - DAY_MS).toISOString()
  const activity = content.badges.filter((b) => b.type === 'activity' && notMystic(b)).slice(0, 8)
  const checkin = content.badges.filter((b) => b.type === 'checkin' && notMystic(b)).slice(0, 8)
  const itemBooks = (content.itemBooks ?? []).slice(0, DEMO_BOOK_COUNT).map((b) => ({ id: b.id, name: b.name, image_url: b.image_url }) as unknown as ItemBookRow)
  const categories = [
    { category: 'mountain', categoryLabel: '산' },
    { category: 'train_subway', categoryLabel: '기차/지하철' },
  ]
  return {
    badges: activity.map((b) => ({
      badge: b as unknown as BadgeRow,
      earned: { id: `demo-earn-${b.id}`, badge_id: b.id, earned_at: earnedAt } as unknown as UserActivityBadgeRow,
    })),
    itemBooks,
    itemBookProgress: itemBooks.map((book, i) => ({ bookId: book.id, completed: false, ...DEMO_BOOK_PROGRESS[i % DEMO_BOOK_PROGRESS.length] })),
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
  // 표지 그림에 글자가 구워진 컨텐츠가 있어(제목 아래로 비친다) 목록 표지는 글자 없는 컨텐츠 이미지로 정한다. 글자 없는 이미지가 없으면 원래 표지다.
  const textFree = pickTextFreeImages(content)
  const exported: MissionRow[] = content.missions
    .filter((m) => (m.reward_badge_ids ?? []).length === 0)
    .slice(0, 5)
    .map((m, i) => ({
      ...scenario,
      id: m.id,
      title: m.title,
      description: m.description,
      mission_type: m.mission_type as MissionRow['mission_type'],
      condition_json: (m.condition_json ?? {}) as MissionRow['condition_json'],
      condition_text: null,
      reward_points: m.reward_points,
      reward_badge_ids: [],
      image_url: textFree.length > 0 ? textFree[i % textFree.length] : m.image_url,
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
export function buildProfileProps(content: IntroContent, now: Date = new Date()): ProfileScreenProps {
  // 데모 유저가 획득한 활동 배지(내보낸 컨텐츠, Mystic·레벨형 제외). 프로필 배지 그리드는 badge_earned 피드 행에서 만든다
  const earnedAt = new Date(now.getTime() - DAY_MS).toISOString()
  const feedItems = content.badges
    .filter((b) => b.type === 'activity' && b.rarity && notMystic(b) && b.image_url)
    .slice(0, DEMO_PROFILE_BADGE_COUNT)
    .map(
      (b, i): ActivityFeedRow => ({
        id: `demo-feed-${i}`,
        user_id: 'demo-user',
        event_type: 'badge_earned',
        event_at: earnedAt,
        created_at: earnedAt,
        strava_activity_id: null,
        metadata: { badge_id: b.id, badge_name: b.name, badge_image_url: b.image_url, rarity: b.rarity },
      }),
    )
  return {
    profile: DEMO_PROFILE,
    feedItems,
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

// ── 시나리오 D·B 캡처 화면(티켓 20261201_0201 C-3) ───────────────────────────────
// 서버 페이지가 DB를 읽어 넘기던 props를 내보낸 컨텐츠와 시나리오·데모 값으로 만든다. 레드 면(«Mystic» 등급·배지 보상 행)은 피한다.

export type GaugeState = 'start' | 'full' | 'next' | 'risen'
export const GAUGE_STATES: readonly GaugeState[] = ['start', 'full', 'next', 'risen']

/**
 * 챕터 게이지 값(가공). 시작 값은 투데이 기본 화면의 챕터(`buildDemoChapter`)와 같고, 차오른 뒤(next)는 그다음 챕터다.
 * start→full→next는 시나리오 D 소식이 쌓이는 동안, start→risen은 시나리오 B 컬렉션 완성 뒤다.
 */
export function buildGaugeChapter(state: GaugeState, tribeName: string | null): TodayScreenProps['chapter'] {
  const start = buildDemoChapter(tribeName)
  if (state === 'start') return start
  const filled = state === 'risen' ? 700 : 1000
  const next = state === 'next'
  const required = next ? 2000 : DEMO_CHAPTER_REQUIRED_JAM
  return {
    ok: true,
    isLastChapter: false,
    tribeName,
    chapterNo: next ? DEMO_CHAPTER_NO + 1 : DEMO_CHAPTER_NO,
    chapterJam: filled,
    requiredJam: required,
    nextChapterNo: next ? DEMO_CHAPTER_NO + 2 : DEMO_CHAPTER_NO + 1,
    progress: Math.floor((filled / required) * 100) / 100,
  }
}

export function buildGaugeTodayProps(content: IntroContent, state: GaugeState): TodayScreenProps {
  return { ...buildTodayProps(content), chapter: buildGaugeChapter(state, content.tribes[0]?.name ?? null) }
}

/** 시나리오 D 소식(최신순). n개가 쌓인 상태: «1/4 만났어요» → … → «미션 완료». 어드민이 쓴 문장을 그대로 그리는 공지형 소식이다 */
export function buildNewsItems(titles: readonly string[], n: number, now: Date = new Date()): NotificationView[] {
  const me = { id: 'demo-user', username: 'demo_runner', displayName: '잼러너', avatarUrl: null }
  const STEP_MS = 5 * 60_000
  return titles
    .slice(0, n)
    .map(
      (title, i): NotificationView => ({
        id: `demo-news-${i}`,
        type: 'announcement',
        payload: { title },
        actorCount: 0,
        actor: null,
        actor2: null,
        me,
        updatedAt: new Date(now.getTime() - (n - i) * STEP_MS).toISOString(),
        warning: false,
      }),
    )
    .reverse()
}

export type NewsScreenProps = ComponentProps<typeof NotificationsClient>

export function buildNewsProps(titles: readonly string[], n: number, now: Date = new Date()): NewsScreenProps {
  return { initialItems: buildNewsItems(titles, n, now), initialCursor: null, initialFailed: false, seenAtSnapshot: null }
}

export const COLLECTION_TOTAL = 9

/** 시나리오 B 컬렉션 상세 값: 칸 9개 중 앞에서부터 filled칸이 채워진 상태 */
export interface CollectionScreenProps {
  name: string
  imageUrl: string | null
  /** 표지 배경색(`item_books.cover_params.bgHex`). 실제 페이지처럼 티켓색을 이 값으로 정한다(없으면 무작위 팔레트) */
  coverBgHex: string | null
  slots: BadgeSlot[]
  filled: number
  total: number
}

export function buildCollectionProps(content: IntroContent, collectionName: string, pieceNames: readonly string[], filled: number, now: Date = new Date()): CollectionScreenProps {
  // 컬렉션 이름과 표지는 같은 컬렉션 행에서, 칸은 그 컬렉션의 RARE 배지 행(이름·그림·등급이 한 행)에서 가져온다. 행이 없으면 그림 없이 이름만 둔다
  const book = content.itemBooks?.find((b) => b.id === SCENARIO_COLLECTION_BOOK_ID)
  const slottedAt = new Date(now.getTime() - DAY_MS).toISOString()
  const slots: BadgeSlot[] = Array.from({ length: COLLECTION_TOTAL }, (_, i) => {
    const name = pieceNames[i] ?? ''
    const badge = findItemBadge(content, SCENARIO_COLLECTION_BOOK_ID, name, ['rare'])
    return {
      badge: { id: badge?.id ?? `demo-piece-${i}`, name: badge?.name ?? name, image_url: badge?.image_url ?? null, rarity: badge?.rarity ?? 'rare' },
      candidates: [],
      slot: i < filled ? { id: `demo-slot-${i}`, slotted_at: slottedAt, inventory_item_id: `demo-item-${i}` } : null,
    }
  })
  return { name: book?.name ?? collectionName, imageUrl: book?.image_url ?? null, coverBgHex: book?.cover_params?.bgHex ?? null, slots, filled: Math.min(filled, COLLECTION_TOTAL), total: COLLECTION_TOTAL }
}

/** 획득 연출에 올릴 아이템 배지의 선택값: 컬렉션 id·이름·등급 후보로 실제 배지 행 하나를 찾는다(시나리오 C `reveal?badge=`) */
export interface RevealPick {
  bookId: string
  name: string
  rarities?: readonly BadgeRarity[]
}

/**
 * 동기화로 얻은 배지 연출 항목. 기본은 장소의 체크인 배지(시나리오 D ⑭)이고, pick을 주면 그 아이템 배지 행이다(시나리오 C ㉒).
 * 이름·그림·등급은 배지 한 행에서 나오고, 설명만 시나리오 문구다. 행이 없으면 다른 그림을 끌어오지 않고 이름만 둔다.
 */
export function buildRevealItems(content: IntroContent, placeName: string, description: string, pick?: RevealPick): RevealBadge[] {
  const badge = pick ? findItemBadge(content, pick.bookId, pick.name, pick.rarities) : findCheckinBadgeForPlace(content, placeName)
  const fallbackName = pick?.name ?? placeName
  return [{ id: badge?.id ?? 'demo-checkin-badge', name: badge?.name ?? fallbackName, description, imageUrl: badge?.image_url ?? null, rarity: badge?.rarity ?? 'common' }]
}

/** 장소 카드에 드랍된 배지 하나: 이름과 컬렉션·등급 후보로 실제 아이템 배지 행을 찾는다 */
export interface PoiPiece {
  name: string
  bookId: string
  rarities?: readonly BadgeRarity[]
  /** 드랍한 사람 이름(데모 닉네임). 없으면 «김서연» 식 가상 이름이다 */
  dropper?: string
  /** 개체 일련번호(시나리오 A). 없으면 일련번호가 없는 드랍이다 */
  serial?: { prefix: string; number: number }
}

export interface PoiCardScreenProps {
  poi: NearbyPoi
  drops: PickupDrop[]
}

/** 장소 카드 화면 값. pieces가 비면 «드랍된 배지 없음» 상태다. 드랍한 이름은 가공한 데모 닉네임이다 */
export function buildPoiCardProps(content: IntroContent, placeName: string, pieces: readonly PoiPiece[], now: Date = new Date(), poiId?: string): PoiCardScreenProps {
  // 같은 이름의 장소가 여럿일 수 있어 id를 주면 그 행을 먼저 쓴다(시나리오 C)
  const fromContent = (poiId ? content.pois.find((p) => p.id === poiId) : undefined) ?? content.pois.find((p) => p.name === placeName)
  const droppedAt = new Date(now.getTime() - 3_600_000).toISOString()
  return {
    poi: {
      id: fromContent?.id ?? 'demo-poi',
      name: placeName,
      latitude: fromContent?.latitude ?? 37.5716,
      longitude: fromContent?.longitude ?? 126.9769,
      availableDrops: pieces.length,
      inDropRange: true,
      poiTier: 1,
      distance_meters: 24,
      available_drops_count: pieces.length,
      in_drop_range: true,
      poi_tier: 1,
    },
    drops: pieces.map((piece, i): PickupDrop => {
      const badge = findItemBadge(content, piece.bookId, piece.name, piece.rarities)
      return {
        id: `demo-piece-drop-${i}`,
        badge_id: badge?.id ?? `demo-piece-badge-${i}`,
        badge_name: badge?.name ?? piece.name,
        badge_rarity: (badge?.rarity as string) ?? 'rare',
        badge_image_url: badge?.image_url ?? null,
        dropper_name: piece.dropper ?? DEMO_DROPPER_NAMES[i % DEMO_DROPPER_NAMES.length],
        dropped_at: droppedAt,
        serial: piece.serial ? formatSerial(piece.serial.prefix, piece.serial.number) : null,
        serial_prefix: piece.serial?.prefix ?? null,
        serial_number: piece.serial?.number ?? null,
        expires_at: null,
      }
    }),
  }
}

// ── 시나리오 C 믹스 화면(티켓 20261201_1042) ────────────────────────────────────
// `(main)/combine/page.tsx`가 DB를 읽어 넘기던 props를 내보낸 레시피·칸·배지 행과 데모 가방으로 만든다. 슬롯 후보와 보상 배지는 RARE 행만 둔다(Mystic·레드 면 없음).

export type CombineScreenProps = ComponentProps<typeof CombineClient>
/** 믹스 화면 캡처가 쓰는 꽂힌 칸 수(재료 0·1·3·5칸) */
export const COMBINE_FILLED_STEPS = [0, 1, 3, 5] as const

/** 실제 레시피 «녹음 부스의 셔터 소리»의 믹스 화면 값. 가방에는 칸마다 RARE 재료가 하나씩 있다. 레시피 행이 없으면 레시피 목록이 비어 있는 화면이다 */
export function buildCombineProps(content: IntroContent, now: Date = new Date()): CombineScreenProps {
  const recipe = content.recipes?.find((r) => r.id === SCENARIO_C_RECIPE_ID)
  if (!recipe) return { items: [], publicRecipes: [], ownedConditionBadgeIds: [], pendingCount: 0 }
  const rare = (id: string) => content.badges.find((b) => b.id === id && b.rarity === 'rare' && b.image_url) ?? null
  const slotRows = (content.recipeSlots ?? []).filter((s) => s.recipe_id === recipe.id).sort((a, b) => a.slot_order - b.slot_order)
  const slots = slotRows.map((s) => ({
    id: s.id,
    slot_order: s.slot_order,
    badge_type: s.badge_type as CombineScreenProps['publicRecipes'][number]['slots'][number]['badge_type'],
    candidates: s.allowed_badge_ids.flatMap((id) => {
      const b = rare(id)
      return b ? [{ id: b.id, name: b.name, image_url: b.image_url, rarity: b.rarity as BadgeRarity }] : []
    }),
  }))
  const rewardBadges = recipe.reward_badge_ids.flatMap((id) => {
    const b = rare(id)
    return b ? [{ id: b.id, name: b.name, image_url: b.image_url, rarity: b.rarity as BadgeRarity, description: '' }] : []
  })
  const items = slots.flatMap((slot, i) => {
    const c = slot.candidates[0]
    return c
      ? [{ id: `demo-item-${i}`, badge_id: c.id, serial_prefix: null, serial_number: i + 1, badge: { id: c.id, name: c.name, image_url: c.image_url, rarity: c.rarity ?? null } }]
      : []
  })
  const publicRecipe: CombineScreenProps['publicRecipes'][number] = {
    id: recipe.id,
    name: recipe.name,
    reward_points: recipe.reward_points,
    reward_badge_ids: rewardBadges.map((b) => b.id),
    valid_from: null,
    valid_until: null,
    description: recipe.description,
    reward_locked: false,
    allow_no_reward: false,
    grade_mode: recipe.grade_mode === 'follow_materials' ? 'follow_materials' : 'fixed',
    created_at: new Date(now.getTime() - 30 * DAY_MS).toISOString(),
    slots,
    rewardBadges,
  }
  return { items, publicRecipes: [publicRecipe], ownedConditionBadgeIds: [], pendingCount: 0 }
}

/** 믹스 결과(성공) 획득 연출 항목: 레시피 보상 RARE 배지 한 행. 실제 흐름은 배지 카드만 보여 준다(포인트는 믹스 화면 보상 행에 있다) */
export function buildCombineResultItems(content: IntroContent): RevealBadge[] {
  return buildCombineProps(content).publicRecipes[0]?.rewardBadges.map((b) => ({ id: b.id, name: b.name, description: b.description ?? '', imageUrl: b.image_url, rarity: b.rarity })) ?? []
}

// ── 시나리오 A 캡처 화면(티켓 20261201_1256) ────────────────────────────────────
// 실제 미션·장소·아이템 행으로 만든다. 레드 면(Mystic)·배지 보상 행은 없다. 사람 이름 «박민준»·«정소윤»는 데모 닉네임이다(실제 유저가 아니다).

/** 실제 시트의 일련번호 표기: 4자리 prefix + 6자리 zero-pad 숫자 */
export const formatSerial = (prefix: string, n: number) => `${prefix}${String(n).padStart(6, '0')}`

/**
 * 실제 미션 «드랍하고, 픽업하고, 이어가기»의 상세 화면 값. 제목·설명·조건·보상·표지는 행 그대로이고 기간만 기준 시각에서 상대로 잡는다.
 * 행이 없으면(내보내기 전) 다른 미션을 끌어오지 않고 제목만 시나리오 문구로 둔다. 조건 불릿은 라벨 행이 모두 있을 때만 만든다(없으면 null이라 화면이 조건 문구로 물러선다).
 */
export function buildRelayMissionProps(content: IntroContent, now: Date = new Date()): ComponentProps<typeof MissionDetailClient> {
  const row = content.missionDetails?.find((m) => m.id === SCENARIO_A_MISSION_ID)
  const base = buildScenarioMission(content, now)
  const mission: MissionRow = row
    ? {
        ...base,
        id: row.id,
        title: row.title,
        description: row.description,
        mission_type: row.mission_type as MissionRow['mission_type'],
        condition_json: (row.condition_json ?? {}) as MissionRow['condition_json'],
        condition_text: row.condition_text,
        reward_points: row.reward_points,
        reward_badge_ids: [],
        status_display_type: (row.status_display_type ?? base.status_display_type) as MissionRow['status_display_type'],
        image_url: row.image_url,
      }
    : { ...base, id: SCENARIO_A_MISSION_ID, title: d.intro.scenarioA.missionTitle, description: null, condition_text: null, condition_json: {}, reward_points: null, image_url: null }
  const labels = new Map((content.metricLabels ?? []).map((l) => [l.metric_key, { label: l.label_ko, unit: l.unit_ko }]))
  const keys = conditionBulletKeys(mission.mission_type, mission.condition_json)
  const bullets = row && keys.length > 0 ? buildConditionBullets(mission.mission_type, mission.condition_json, labels) : null
  return { ...buildMissionProps(content), mission, conditionBullets: bullets }
}

/** «종이 버스표» 한 장(데모 일련번호 42). 이름·그림·등급은 실제 배지 한 행에서 나온다 */
const relayPiece = (dropper?: string): PoiPiece => ({
  name: d.intro.scenarioA.itemName,
  bookId: SCENARIO_A_BOOK_ID,
  rarities: ['rare'],
  dropper,
  serial: { prefix: SCENARIO_A_SERIAL_PREFIX, number: d.intro.scenarioA.serialNumber },
})

export type RelayCardState = 'empty' | 'dropped'

/** 시나리오 A 장소 카드 값: place는 0=남산, 1=북악산. dropped는 «박민준»이 드랍한(남산) 또는 내가 드랍한(북악산) 종이 버스표가 놓인 상태다 */
export function buildRelayPoiCardProps(content: IntroContent, place: 0 | 1, state: RelayCardState, poiId: string): PoiCardScreenProps {
  const a = d.intro.scenarioA
  const dropper = place === 0 ? a.people.dropper : undefined
  return buildPoiCardProps(content, a.places[place], state === 'dropped' ? [relayPiece(dropper)] : [], undefined, poiId)
}

/** 픽업 시트의 드랍 한 건(«박민준»이 드랍한 종이 버스표, 일련번호 보임) */
export function buildRelayPickupDrop(content: IntroContent, poiId: string): PickupDrop {
  const [drop] = buildRelayPoiCardProps(content, 0, 'dropped', poiId).drops
  return drop
}

/** 드랍 개체 선택 시트가 보여 줄 개체들(내가 가진 같은 배지 두 장, 일련번호만 다르다). 이름·그림·등급은 같은 배지 행이다 */
export interface RelayDropCandidates {
  badgeName: string
  badgeImageUrl: string | null
  rarity: BadgeRarity
  candidates: Array<{ id: string; serial_number: number; serial_prefix: string | null; expires_at: string | null }>
}
const OTHER_SERIAL_NUMBER = 7
export function buildRelayDropCandidates(content: IntroContent): RelayDropCandidates {
  const badge = findItemBadge(content, SCENARIO_A_BOOK_ID, d.intro.scenarioA.itemName, ['rare'])
  const item = (id: string, n: number) => ({ id, serial_number: n, serial_prefix: SCENARIO_A_SERIAL_PREFIX, expires_at: null })
  return {
    badgeName: badge?.name ?? d.intro.scenarioA.itemName,
    badgeImageUrl: badge?.image_url ?? null,
    rarity: (badge?.rarity as BadgeRarity | null) ?? 'rare',
    candidates: [item('demo-mine-0', OTHER_SERIAL_NUMBER), item('demo-mine-1', d.intro.scenarioA.serialNumber)],
  }
}

/** 소식: «정소윤님이 종이 버스표를 픽업했어요»가 맨 위인 화면. 행위자는 데모 닉네임이고 사진이 없다 */
export function buildRelayNewsProps(content: IntroContent, now: Date = new Date()): NewsScreenProps {
  const a = d.intro.scenarioA
  const badge = findItemBadge(content, SCENARIO_A_BOOK_ID, a.itemName, ['rare'])
  const me = { id: 'demo-user', username: 'demo_runner', displayName: '잼러너', avatarUrl: null }
  const picker = { id: 'demo-picker', username: 'demo_picker', displayName: a.people.picker, avatarUrl: null }
  const item: NotificationView = {
    id: 'demo-news-picked-up',
    type: 'drop_picked_up',
    payload: { actor_ids: [picker.id], badge_ids: [badge?.id ?? 'demo-piece-badge'], badge_name: badge?.name ?? a.itemName },
    actorCount: 1,
    actor: picker,
    actor2: null,
    me,
    updatedAt: new Date(now.getTime() - 60_000).toISOString(),
    warning: false,
  }
  return { initialItems: [item], initialCursor: null, initialFailed: false, seenAtSnapshot: null }
}

// ── 철학 마디 ③④⑤ 캡처 화면(티켓 20261201_1446 C-5b) ─────────────────────────────
// 실제 화면 컴포넌트(TodayStatusStrip·FeedSection·TribeStep)에 넘길 props만 만든다. 행을 못 찾으면 다른 행의 값을 끌어오지 않고 그 행을 뺀다. Mystic은 후보가 아니다.

/**
 * ③ Strava를 아직 동기화하지 않은 사람의 투데이. 카드는 오픈 ②와 같은 실제 홈 피드 카드이고, «진행» 칸은 `d.todayStatus.stravaCta`,
 * 오른쪽 칸은 신규 유저가 보는 «팔로잉» 시작 안내다.
 */
export function buildStravaTodayProps(content: IntroContent): TodayScreenProps {
  return { ...buildOpenTodayProps(content), status: { left: STRAVA_LEFT_STATUS, right: OPEN_RIGHT_STATUS } }
}

/** ④ 친구 활동 피드 행의 가공 친구 id. 실제 유저 id가 아니다. 이름 «이하루»·«박민준»은 화면에 없고 `/intro`가 이름표로 얹는다 */
export const FEED_FRIEND_IDS = ['demo-friend-1', 'demo-friend-2', 'demo-friend-3', 'demo-friend-4'] as const

export interface FeedScreenProps {
  feedItems: ActivityFeedRow[]
  friendProfileHrefs: Record<string, string>
}

/**
 * ④ 친구 활동 피드: 배지 획득(Rare) · 미션 완료 · 배지 획득(Epic) · 아이템 픽업 순이다.
 * 배지 이름·그림·등급은 배지 한 행에서, 미션 제목·보상·표지는 실제 미션 행 하나에서, 픽업 장소 이름은 실제 장소 행에서 온다.
 * 시각은 기준 시각에서 위 행일수록 가까운 상대 값이다(화면은 «n분 전»으로 그린다).
 */
export function buildFeedProps(content: IntroContent, now: Date = new Date()): FeedScreenProps {
  const MINUTE_MS = 60_000
  const at = (row: number) => new Date(now.getTime() - (row + 1) * 7 * MINUTE_MS).toISOString()
  const row = (i: number, event_type: ActivityFeedRow['event_type'], metadata: Record<string, unknown>): ActivityFeedRow => ({
    id: `demo-feed-friend-${i}`,
    user_id: FEED_FRIEND_IDS[i],
    event_type,
    event_at: at(i),
    created_at: at(i),
    strava_activity_id: null,
    metadata,
  })
  const earned = (i: number, rarity: 'rare' | 'epic'): ActivityFeedRow[] => {
    const badge = pickFeedBadge(content, rarity)
    return badge ? [row(i, 'badge_earned', { badge_id: badge.id, badge_name: badge.name, badge_image_url: badge.image_url, rarity: badge.rarity })] : []
  }
  const missionRow =
    [...(content.missionDetails ?? []), ...content.missions].find((m) => m.id === SCENARIO_A_MISSION_ID) ??
    content.missions.find((m) => (m.reward_points ?? 0) > 0 && (m.reward_badge_ids ?? []).length === 0)
  const mission: ActivityFeedRow[] = missionRow
    ? [row(1, 'mission_completed', { mission_id: missionRow.id, mission_title: missionRow.title, mission_image_url: missionRow.image_url, reward_points: missionRow.reward_points })]
    : []
  const pickedBadge = findItemBadge(content, SCENARIO_A_BOOK_ID, d.intro.scenarioA.itemName, ['rare'])
  const pickedPoi = content.pois.find((p) => p.id === SCENARIO_A_POI_IDS[0])
  const picked: ActivityFeedRow[] =
    pickedBadge && pickedPoi
      ? [row(3, 'item_picked_up', { badge_id: pickedBadge.id, badge_name: pickedBadge.name, badge_image_url: pickedBadge.image_url, rarity: pickedBadge.rarity, poi_name: pickedPoi.name })]
      : []
  const feedItems = [...earned(0, 'rare'), ...mission, ...earned(2, 'epic'), ...picked]
  return { feedItems, friendProfileHrefs: Object.fromEntries(FEED_FRIEND_IDS.map((id, i) => [id, `/demo_friend_${i + 1}`])) }
}

export interface TribeScreenProps {
  tribes: TribeOption[]
  /** 선택된 트라이브 id. 선택이 없으면 null */
  selectedTribeId: string | null
}

/** 트라이브 선택 화면에 보이는 활성 트라이브(`sort_order` 순, 같은 값이면 내보낸 순서). 실제 화면이 읽는 열만 둔다 */
export function buildTribeOptions(content: IntroContent): TribeOption[] {
  return content.tribes
    .map((t, i) => ({ t, i }))
    .sort((a, b) => a.t.sort_order - b.t.sort_order || a.i - b.i)
    .map(({ t }) => ({ id: t.id, name: t.name, tagline: t.tagline, image_url: t.image_url }))
}

/** ⑤ 트라이브 선택 화면. pick은 0이면 선택 없음, 1~N이면 N번째 트라이브가 선택된 상태다 */
export function buildTribeProps(content: IntroContent, pick: number): TribeScreenProps {
  const tribes = buildTribeOptions(content)
  return { tribes, selectedTribeId: pick >= 1 ? (tribes[pick - 1]?.id ?? null) : null }
}
