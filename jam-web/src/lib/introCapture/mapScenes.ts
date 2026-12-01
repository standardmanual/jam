/**
 * /intro 지도 캡처 7장의 장면 값 (티켓 20261201_1718 C-6)
 *
 * 실제 체크인 화면(`DropsClient`)을 제공받은 지도 이미지 위에 그린다. 이 파일은 장면마다 «고정 응답(마커·장소·카드 속 드랍)»,
 * «데모 유저가 서 있는 자리», «지도 중심·축척»을 정한다. 서버 값이라 DOM·브라우저에 의존하지 않는다.
 *
 * 마커는 실제 POI 좌표를 같은 투영(`fakeNaverMaps.projectToPixel`)으로 놓은 것이다. 보기 좋게 손으로 옮기지 않는다 — 조절하는 것은 중심·축척뿐이다.
 * 이미지의 지명·좌표는 쓰지 않는다. 이미지는 용산·동작 일대라 시나리오 장소(광화문·서울숲·뚝섬)와 지역이 다르고, 이미지 파일만 바꾸면 해소된다.
 */
import { d } from '@/lib/i18n'
import type { PickupDrop } from '@/app/(main)/drops/BadgeDetailSheet'
import type { IntroContent } from './content'
import type { CaptureId } from './captureMeta'
import { buildPoiCardProps, type PoiPiece } from './buildProps'
import { buildApiFixtures, distanceMeters, toNearbyPoi, type ApiFixtures } from './apiFixtures'
import { DEMO_LOCATION } from './demoUser'
import { SCENARIO_COLLECTION_BOOK_ID, SCENARIO_LIMITED_BOOK_ID } from './scenario'

export const MAP_IMAGE_SRC = '/intro/map/base.webp'

export const MAP_SCENE_IDS = ['map', 'card', 'pins', 'limited', 'piece-1', 'piece-2-empty', 'piece-2'] as const
export type MapSceneId = (typeof MAP_SCENE_IDS)[number]

/** 장면 → 캡처 id. targets.json의 id와 같다 */
export const MAP_SCENE_CAPTURE_IDS: Record<MapSceneId, CaptureId> = {
  map: 'checkin-map',
  card: 'checkin-card',
  pins: 'map-pins',
  limited: 'map-poi-limited',
  'piece-1': 'map-poi-piece-1',
  'piece-2-empty': 'map-poi-piece-2-empty',
  'piece-2': 'map-poi-piece-2',
}

export type PoiCardVariant = 'limited' | 'piece-1' | 'piece-2-empty' | 'piece-2'

/** 지도 없는 장소 카드(`poi-card?v=`)와 지도 위 장소 카드가 같이 쓰는 시나리오 D·B의 장소 이름과 드랍된 아이템 배지 */
export function scenarioPoiVariants(): Record<PoiCardVariant, { place: string; pieces: PoiPiece[] }> {
  const b = d.intro.scenarioB
  const piece = (i: number): PoiPiece => ({ name: b.pieces[i], bookId: SCENARIO_COLLECTION_BOOK_ID, rarities: ['rare'] })
  const limited: PoiPiece = { name: d.intro.scenarioD.limitedBadge.name, bookId: SCENARIO_LIMITED_BOOK_ID }
  return {
    limited: { place: d.intro.scenarioD.checkinBadge.name, pieces: [limited] },
    'piece-1': { place: b.places[0], pieces: [piece(0), piece(1), piece(2)] },
    'piece-2-empty': { place: b.places[1], pieces: [piece(3)] },
    'piece-2': { place: b.places[1], pieces: [piece(6), piece(3)] },
  }
}

/**
 * 지도 장면의 시각 값. `metersPerPixel`은 화면 1px의 미터(가로·세로 공통), `anchorY`는 지도 중심이 놓이는 세로 위치(화면 높이 대비)다.
 * 카드가 열린 장면은 카드가 화면 아래에서 올라와 아래쪽 약 60%를 덮으므로, 선택한 장소가 카드 위쪽 띠에 오도록 중심을 위로 올린다
 * (실제 앱이 카드를 열 때 지도를 카드 위로 올려 보여 주는 동작과 같다).
 */
export interface MapSceneView {
  metersPerPixel: number
  anchorY: number
}

/** 카드가 열린 장면에서 선택한 장소가 놓이는 세로 위치(화면 높이 대비). 상단 바 아래, 카드 윗면 위 띠의 가운데쯤이다 */
const CARD_ANCHOR_Y = 0.21

/** 장면별 값. 장면마다 마커가 상단 바·탭바·카드에 가리지 않는지는 시험이 지킨다(`introCaptureMap.test.ts`) */
export const MAP_SCENE_VIEWS: Record<MapSceneId, MapSceneView> = {
  map: { metersPerPixel: 3.2, anchorY: 0.32 },
  card: { metersPerPixel: 2.5, anchorY: CARD_ANCHOR_Y },
  pins: { metersPerPixel: 7, anchorY: 0.5 },
  limited: { metersPerPixel: 2.5, anchorY: CARD_ANCHOR_Y },
  'piece-1': { metersPerPixel: 2.5, anchorY: CARD_ANCHOR_Y },
  'piece-2-empty': { metersPerPixel: 2.5, anchorY: CARD_ANCHOR_Y },
  'piece-2': { metersPerPixel: 2.5, anchorY: CARD_ANCHOR_Y },
}

/** 데모 유저는 장소에서 동쪽으로 이만큼 떨어져 서 있다(드랍 범위 500m 안). 내 위치 파란 점이 선택 마커를 덮지 않게 한다 */
export const USER_OFFSET_EAST_M = 100

/** «9곳 핀» 장면의 핀 수와, 후보를 모으는 반경(m). 이미지 가로폭 안에 모두 들어오는 범위다 */
export const PIN_COUNT = 9
export const PIN_RADIUS_M = 1500

export interface CaptureMapConfig extends MapSceneView {
  imageSrc: string
  /** 데모 유저 위치. 캡처 경로의 위치 조회가 이 값을 돌려준다 */
  user: { latitude: number; longitude: number }
}

export interface MapScene {
  id: MapSceneId
  fixtures: ApiFixtures
  map: CaptureMapConfig
  /** 장소 카드가 열린 장면의 장소(지도 카메라가 이 장소로 옮겨 간다). 없으면 카드 없는 지도 */
  poi: { id: string; latitude: number; longitude: number } | null
}

const EARTH_RADIUS_M = 6371008.8

function offsetEast(point: { latitude: number; longitude: number }, meters: number): { latitude: number; longitude: number } {
  const dLng = (meters / (EARTH_RADIUS_M * Math.cos((point.latitude * Math.PI) / 180))) * (180 / Math.PI)
  return { latitude: point.latitude, longitude: point.longitude + dLng }
}

const metersBetween = (a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) =>
  distanceMeters(a.latitude, a.longitude, b.latitude, b.longitude)

/**
 * 서울숲역·뚝섬역을 시작으로, 이미 고른 곳에서 가장 먼 곳을 하나씩 더해 흩어진 핀 `count`곳을 고른다(후보는 서울숲역 반경 `radiusM` 안).
 * 같은 입력이면 같은 결과다(후보를 id 순으로 훑는다).
 */
export function pickScatteredPois(content: IntroContent, seedNames: readonly string[], count: number, radiusM: number) {
  const seeds = seedNames.map((name) => content.pois.find((p) => p.name === name)).filter((p): p is IntroContent['pois'][number] => Boolean(p))
  if (seeds.length === 0) return []
  const candidates = content.pois.filter((p) => metersBetween(seeds[0], p) <= radiusM).sort((a, b) => (a.id < b.id ? -1 : 1))
  const picked = [...seeds]
  while (picked.length < count) {
    let best: (typeof picked)[number] | null = null
    let bestGap = -1
    for (const p of candidates) {
      if (picked.includes(p)) continue
      const gap = Math.min(...picked.map((q) => metersBetween(p, q)))
      if (gap > bestGap) {
        bestGap = gap
        best = p
      }
    }
    if (!best) break
    picked.push(best)
  }
  return picked
}

function cardScene(content: IntroContent, id: PoiCardVariant): MapScene {
  const { place, pieces } = scenarioPoiVariants()[id]
  const card = buildPoiCardProps(content, place, pieces)
  const user = offsetEast({ latitude: card.poi.latitude, longitude: card.poi.longitude }, USER_OFFSET_EAST_M)
  const fixtures = buildApiFixtures(content, { user, poiDrops: card.drops as PickupDrop[], focusPoiId: card.poi.id })
  return { id, fixtures, map: { ...MAP_SCENE_VIEWS[id], imageSrc: MAP_IMAGE_SRC, user }, poi: { id: card.poi.id, latitude: card.poi.latitude, longitude: card.poi.longitude } }
}

export function buildMapScene(content: IntroContent, id: MapSceneId): MapScene {
  if (id === 'limited' || id === 'piece-1' || id === 'piece-2-empty' || id === 'piece-2') return cardScene(content, id)

  if (id === 'pins') {
    const pins = pickScatteredPois(content, d.intro.scenarioB.places, PIN_COUNT, PIN_RADIUS_M)
    const lats = pins.map((p) => p.latitude)
    const lngs = pins.map((p) => p.longitude)
    const user = { latitude: (Math.min(...lats) + Math.max(...lats)) / 2, longitude: (Math.min(...lngs) + Math.max(...lngs)) / 2 }
    const fixtures: ApiFixtures = {
      drops: { pois: pins.map((p) => toNearbyPoi(p, metersBetween(user, p), true)) },
      checkinBadges: { pois: [], clusters: [] },
      poiDrops: { drops: [] },
      inventoryItems: { items: [] },
    }
    return { id, fixtures, map: { ...MAP_SCENE_VIEWS[id], imageSrc: MAP_IMAGE_SRC, user }, poi: null }
  }

  // map·card: 데모 위치 근처의 가까운 장소와 체크인 배지 마커. card는 가장 가까운 드랍 지점의 카드가 열린 상태다
  const user = offsetEast(DEMO_LOCATION, USER_OFFSET_EAST_M)
  const fixtures = buildApiFixtures(content, { user })
  const nearest = id === 'card' ? fixtures.drops.pois[0] : undefined
  return { id, fixtures, map: { ...MAP_SCENE_VIEWS[id], imageSrc: MAP_IMAGE_SRC, user }, poi: nearest ? { id: nearest.id, latitude: nearest.latitude, longitude: nearest.longitude } : null }
}
