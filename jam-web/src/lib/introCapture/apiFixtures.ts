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
/** 가공한 데모 닉네임(실제 유저 이름이 아니다) */
const DEMO_DROPPER_NAMES = ['잼러너A', '잼러너B', '잼러너C', '잼러너D']

function distanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const a =
    Math.sin(toRad(lat2 - lat1) / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(toRad(lng2 - lng1) / 2) ** 2
  return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export function buildApiFixtures(content: IntroContent): ApiFixtures {
  const sorted = content.pois
    .map((p) => ({ p, meters: distanceMeters(DEMO_LOCATION.latitude, DEMO_LOCATION.longitude, p.latitude, p.longitude) }))
    .sort((a, b) => a.meters - b.meters)
  // 가까운 앞쪽은 드랍 지점(마커를 누르면 장소 카드가 열린다), 그 뒤는 체크인 배지 마커다
  const nearby = sorted.slice(0, NEARBY_COUNT).map(
    ({ p, meters }, i): NearbyPoi => ({
      id: p.id,
      name: p.name,
      latitude: p.latitude,
      longitude: p.longitude,
      availableDrops: i < IN_RANGE_COUNT ? 1 : 0,
      inDropRange: i < IN_RANGE_COUNT,
      poiTier: 1,
      distance_meters: Math.round(meters),
      available_drops_count: i < IN_RANGE_COUNT ? 1 : 0,
      in_drop_range: i < IN_RANGE_COUNT,
      poi_tier: 1,
    }),
  )
  const images = content.badges.filter((b) => b.type === 'checkin' && b.rarity !== 'mystic' && b.image_url)
  const markers = sorted.slice(NEARBY_COUNT, NEARBY_COUNT + MARKER_COUNT).map(
    ({ p }, i): PoiBadgeMarker => ({
      poi_id: p.id,
      badge_id: images[i % Math.max(1, images.length)]?.id ?? p.id,
      name: p.name,
      latitude: p.latitude,
      longitude: p.longitude,
      image_url: images[i % Math.max(1, images.length)]?.image_url ?? null,
      earned: true,
    }),
  )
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
    poiDrops: { drops: poiDrops },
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
