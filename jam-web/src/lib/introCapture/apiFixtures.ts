/**
 * /intro 캡처 경로의 클라이언트 GET `/api` 고정 응답 (티켓 20261201_0030 C-2)
 *
 * 체크인 화면은 지도 마커·장소를 `/api`에서 받는다. 캡처 경로는 실제 요청을 보내지 않고, 내보낸 컨텐츠로 만든 이 JSON을
 * 브라우저 안에서 곧바로 돌려준다(`CaptureShell`의 fetch 막기). 목록에 없는 경로와 GET이 아닌 요청은 전부 거절한다.
 */
import type { NearbyPoi } from '@/types/drops'
import type { PoiBadgeMarker } from '@/components/map/MapView'
import type { PickupDrop } from '@/app/(main)/drops/BadgeDetailSheet'
import type { IntroContent } from './content'
import { DEMO_LOCATION } from './demoUser'

export interface ApiFixtures {
  /** GET /api/drops?lat&lng */
  drops: { pois: NearbyPoi[] }
  /** GET /api/checkin-badges?... */
  checkinBadges: { pois: PoiBadgeMarker[]; clusters: never[] }
  /** GET /api/drops/poi/{id}: 장소 카드에 보일 드랍된 아이템 배지. 드랍한 사람 이름은 가공한 데모 닉네임이다 */
  poiDrops: { drops: PickupDrop[] }
  /** GET /api/inventory/items */
  inventoryItems: { items: never[] }
  /** true면 동기화 알약을 눌러도 요청이 나가지 않고 «진행 중»에 머문다(응답이 영영 오지 않는다). 시나리오 D ⑭ 캡처용(티켓 20261201_0201) */
  syncHang?: boolean
}

/** 동기화 진행 중 화면용: 네트워크로 나가는 요청은 없다 */
export const SYNC_PATH = '/api/strava/sync'

const IN_RANGE_COUNT = 3
const NEARBY_COUNT = 8
const MARKER_COUNT = 6
const POI_DROP_COUNT = 4
/** 체크인 배지 마커를 모으는 반경(m). 실제 API도 지도에 보이는 범위의 마커만 돌려주므로 화면(가로 약 1.2km·세로 약 2km)에 들어오는 가까운 곳만 둔다 */
const MARKER_RADIUS_M = 900
/** 체크인 배지 마커로 쓰는 장소 분류(상호가 아닌 것만). 병원·약국·편의점·음식점·학교는 쓰지 않는다 */
const MARKER_CATEGORIES = new Set(['train_subway', 'park', 'tourist_attraction', 'mountain', 'nature', 'stadium'])
/** 가공한 데모 닉네임(실제 유저 이름이 아니다) */
export const DEMO_DROPPER_NAMES = ['김서연', '이도현', '최지우', '정하윤']

export function distanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const a =
    Math.sin(toRad(lat2 - lat1) / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(toRad(lng2 - lng1) / 2) ** 2
  return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export interface ApiFixtureOptions {
  /** 데모 유저가 서 있는 자리. 가까운 순 정렬과 장소 카드의 거리(m)가 이 자리를 따른다. 기본은 `DEMO_LOCATION` */
  user?: { latitude: number; longitude: number }
  /** 장소 카드에 보일 드랍. 기본은 데모 아이템 배지 몇 장이다(티켓 20261201_1718: 지도 장면은 장소마다 정해 준다) */
  poiDrops?: PickupDrop[]
  /** 장소 카드가 열릴 장소 id. 카드는 드랍 범위 안 장소만 여므로, 이 장소를 가장 가까운 드랍 지점으로 둔다(거리는 실제 값 그대로) */
  focusPoiId?: string
}

/** 장소 한 곳의 근처 목록 행. `withDrops`면 드랍이 있고 드랍 범위 안인 지점이다 */
export function toNearbyPoi(p: { id: string; name: string; latitude: number; longitude: number }, meters: number, withDrops: boolean): NearbyPoi {
  return {
    id: p.id,
    name: p.name,
    latitude: p.latitude,
    longitude: p.longitude,
    availableDrops: withDrops ? 1 : 0,
    inDropRange: withDrops,
    poiTier: 1,
    distance_meters: Math.round(meters),
    available_drops_count: withDrops ? 1 : 0,
    in_drop_range: withDrops,
    poi_tier: 1,
  }
}

export function buildApiFixtures(content: IntroContent, options: ApiFixtureOptions = {}): ApiFixtures {
  const user = options.user ?? DEMO_LOCATION
  const sorted = content.pois
    .map((p) => ({ p, meters: distanceMeters(user.latitude, user.longitude, p.latitude, p.longitude) }))
    .sort((a, b) => a.meters - b.meters)
  const focusIndex = options.focusPoiId ? sorted.findIndex(({ p }) => p.id === options.focusPoiId) : -1
  if (focusIndex > 0) sorted.unshift(...sorted.splice(focusIndex, 1))
  // 가까운 앞쪽은 드랍 지점(마커를 누르면 장소 카드가 열린다), 그 뒤는 체크인 배지 마커다
  const nearby = sorted.slice(0, NEARBY_COUNT).map(({ p, meters }, i) => toNearbyPoi(p, meters, i < IN_RANGE_COUNT))
  // 체크인 배지 마커: 장소가 실제로 연결한 체크인 배지(`linked_badge_id`)의 그림을 그 장소 이름과 한 짝으로 쓴다. 동네 병원·약국·가게 같은
  // 상호명이 소개 페이지에 나오지 않도록 역·공원·명소처럼 상호가 아닌 분류만 고른다(이름 라벨이 서로 가리는 것도 막는다)
  const badgeById = new Map(content.badges.map((b) => [b.id, b]))
  const nearbyIds = new Set(nearby.map((n) => n.id))
  const markers = sorted
    .filter(({ p, meters }) => !nearbyIds.has(p.id) && MARKER_CATEGORIES.has(p.category) && meters <= MARKER_RADIUS_M)
    .flatMap(({ p }): PoiBadgeMarker[] => {
      const badge = p.linked_badge_id ? badgeById.get(p.linked_badge_id) : undefined
      if (!badge || badge.type !== 'checkin' || badge.rarity === 'mystic' || !badge.image_url) return []
      return [{ poi_id: p.id, badge_id: badge.id, name: p.name, latitude: p.latitude, longitude: p.longitude, image_url: badge.image_url, earned: true }]
    })
    .slice(0, MARKER_COUNT)
  const dropped = content.badges.filter((b) => b.type === 'item' && b.rarity && b.rarity !== 'mystic' && b.image_url).slice(0, POI_DROP_COUNT)
  const droppedAt = new Date(Date.now() - 3_600_000).toISOString()
  const poiDrops = dropped.map(
    (b, i): PickupDrop => ({
      id: `demo-drop-${i}`,
      badge_id: b.id,
      badge_name: b.name,
      badge_rarity: b.rarity as string,
      badge_image_url: b.image_url,
      dropper_name: DEMO_DROPPER_NAMES[i % DEMO_DROPPER_NAMES.length],
      dropped_at: droppedAt,
      serial: null,
      serial_prefix: null,
      serial_number: null,
      expires_at: null,
    }),
  )
  return {
    drops: { pois: nearby },
    checkinBadges: { pois: markers, clusters: [] },
    poiDrops: { drops: options.poiDrops ?? poiDrops },
    inventoryItems: { items: [] },
  }
}

/** 고정 응답이 있는 GET 경로면 그 본문, 아니면 undefined(거절) */
export function resolveApiFixture(pathname: string, fixtures: ApiFixtures | null): unknown {
  if (!fixtures) return undefined
  if (pathname === '/api/drops') return fixtures.drops
  if (pathname === '/api/checkin-badges') return fixtures.checkinBadges
  if (/^\/api\/drops\/poi\/[^/]+$/.test(pathname)) return fixtures.poiDrops
  if (pathname === '/api/inventory/items') return fixtures.inventoryItems
  return undefined
}

let activeFixtures: ApiFixtures | null = null

/** 이 페이지에서 쓸 고정 응답을 등록한다(캡처 경로 렌더 때 한 번) */
export function setActiveFixtures(fixtures: ApiFixtures | null) {
  activeFixtures = fixtures
}
export function getActiveFixtures(): ApiFixtures | null {
  return activeFixtures
}
