/**
 * /intro 지도 캡처 7장: 장면 값·번들 경계·캡처 스크립트 계약 (티켓 20261201_1718 C-6)
 * 실행: cd jam-web && npx vitest run src/lib/introCapture/__tests__/introCaptureMap.test.ts
 */
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { introContent } from '../content'
import { CAPTURE_IDS } from '../captureMeta'
import { MAP_IMAGE_SRC, MAP_SCENE_CAPTURE_IDS, MAP_SCENE_IDS, PIN_COUNT, buildMapScene, scenarioPoiVariants, type MapScene } from '../mapScenes'
import { projectToPixel, zoomForMetersPerPixel } from '../fakeNaverMaps'
import { distanceMeters } from '../apiFixtures'
import { CLUSTER_ZOOM_THRESHOLD } from '@/lib/poi/badge-clustering'
import { d } from '@/lib/i18n'

const webRoot = path.join(__dirname, '..', '..', '..', '..')
const read = (rel: string) => fs.readFileSync(path.join(webRoot, rel), 'utf8')
const config = JSON.parse(read('scripts/intro-capture/targets.json'))

/** 캡처 화면(targets.json의 viewport) */
const SCREEN = { width: config.viewport.width as number, height: config.viewport.height as number }
/** 상단 바(약 56px)와 안전영역 여유까지 가리는 높이, 그리고 아래쪽 탭바·내 위치 단추가 시작하는 높이 */
const TOP_BAR_PX = 100
const BOTTOM_BAND_PX = 700
/** 장소 카드가 올라왔을 때 카드 윗면(화면 아래 탭바 위 여백 92px + 카드 높이 약 500px). 선택 마커는 이보다 위 띠에 있어야 한다 */
const CARD_TOP_PX = 250
const EDGE_PX = 12
/** 내 위치 파란 점 지름 */
const USER_DOT_PX = 20

interface Box {
  name: string
  x: number
  y: number
  w: number
  h: number
}

/** `MapView`의 마커 크기 규칙(줌 배율 1.3/1.69/2.08, 서클 0.6배·선택 26/20, 배지 24px)을 따른 마커 상자. 규칙이 바뀌면 이 시험이 알려 준다 */
const zoomScale = (zoom: number) => (zoom >= 19 ? 2.08 : zoom >= 16 ? 1.69 : 1.3)

function sceneGeometry(scene: MapScene) {
  const view = scene.map
  const user = { lat: view.user.latitude, lng: view.user.longitude }
  // 지도 중심: 카드가 열린 장면은 선택한 장소(`focusPoi`로 옮겨 간다), 아니면 유저 위치
  const center = scene.poi ? { lat: scene.poi.latitude, lng: scene.poi.longitude } : user
  const zoom = zoomForMetersPerPixel(view.metersPerPixel, center.lat)
  const scale = zoomScale(zoom)
  const at = (p: { latitude: number; longitude: number }) => projectToPixel(center, { lat: p.latitude, lng: p.longitude }, SCREEN, view)

  const circles: Box[] = []
  let selected: Box | null = null
  for (const p of scene.fixtures.drops.pois) {
    const isSelected = p.id === scene.poi?.id
    const size = Math.round((isSelected ? 26 : 20) * 0.6 * scale)
    const { x, y } = at(p)
    const box = { name: p.name, x: x - size / 2, y: y - size / 2, w: size, h: size }
    circles.push(box)
    if (isSelected) selected = box
  }
  const badges: Box[] = []
  const badgeSize = Math.round(24 * scale)
  const lift = Math.round(10 * scale)
  for (const p of scene.fixtures.checkinBadges.pois) {
    const { x, y } = at(p)
    // 이름 라벨 폭은 글자 수에 따라 늘어난다(14px 글자 + 좌우 6px). 마커 콘텐츠 폭 72px보다 좁아지지 않는다
    const width = Math.max(72, p.name.length * 14 + 12)
    badges.push({ name: p.name, x: x - width / 2, y: y - (badgeSize / 2 + 24 + lift), w: width, h: badgeSize + 24 })
  }
  const userPx = projectToPixel(center, user, SCREEN, view)
  const userDot: Box = { name: '내 위치', x: userPx.x - USER_DOT_PX / 2, y: userPx.y - USER_DOT_PX / 2, w: USER_DOT_PX, h: USER_DOT_PX }
  return { circles, badges, selected, userDot, zoom }
}

const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const inBand = (b: Box) => b.x >= EDGE_PX && b.x + b.w <= SCREEN.width - EDGE_PX && b.y >= TOP_BAR_PX && b.y + b.h <= BOTTOM_BAND_PX

describe('지도 장면: 마커 배치', () => {
  it('장면 7개가 캡처 id 7개와 하나씩 짝이고 모두 알려진 캡처 id다', () => {
    expect(MAP_SCENE_IDS).toHaveLength(7)
    expect(new Set(Object.values(MAP_SCENE_CAPTURE_IDS)).size).toBe(7)
    for (const id of Object.values(MAP_SCENE_CAPTURE_IDS)) expect(CAPTURE_IDS as readonly string[]).toContain(id)
  })

  it.each(['map', 'pins'] as const)('%s: 모든 마커가 화면 안 중간 높이 띠에 들어온다(상단 바·탭바·내 위치 단추에 가리지 않는다)', (id) => {
    const { circles, badges } = sceneGeometry(buildMapScene(introContent, id))
    expect(circles.length).toBeGreaterThan(0)
    const outside = [...circles, ...badges].filter((b) => !inBand(b)).map((b) => b.name)
    expect(outside).toEqual([])
  })

  it('map: 드랍이 있는 마커(강조색)가 여러 개이고 내 위치 파란 점이 그 마커를 덮지 않는다', () => {
    const scene = buildMapScene(introContent, 'map')
    const { circles, userDot } = sceneGeometry(scene)
    const withDrops = scene.fixtures.drops.pois.filter((p) => p.available_drops_count > 0)
    expect(withDrops.length).toBeGreaterThanOrEqual(3)
    for (const p of withDrops) {
      const box = circles.find((c) => c.name === p.name)!
      expect(overlap(box, userDot)).toBe(false)
    }
  })

  it('pins: 핀 9개가 서로 겹치지 않게 흩어지고 묶음 마커로 합쳐지지 않는다', () => {
    const scene = buildMapScene(introContent, 'pins')
    const { circles, zoom } = sceneGeometry(scene)
    expect(scene.fixtures.drops.pois).toHaveLength(PIN_COUNT)
    expect(scene.fixtures.checkinBadges.clusters).toEqual([])
    // 마커 크기 규칙: 줌 16 미만이면 1.3배(서클 약 16px), 묶음 임계값(13)을 넘어야 개별 핀이다
    expect(zoom).toBeGreaterThan(CLUSTER_ZOOM_THRESHOLD)
    expect(zoom).toBeLessThan(16)
    for (let i = 0; i < circles.length; i++) {
      for (let j = i + 1; j < circles.length; j++) expect(overlap(circles[i], circles[j])).toBe(false)
    }
    // 한쪽에 몰리지 않는다: 가로는 화면의 절반 넘게, 세로는 4분의 1 넘게 펼쳐진다
    const xs = circles.map((b) => b.x)
    const ys = circles.map((b) => b.y)
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(SCREEN.width / 2)
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(SCREEN.height / 4)
    // 핀이 모두 드랍이 있는 지점이다(강조색)
    expect(scene.fixtures.drops.pois.every((p) => p.available_drops_count > 0 && p.in_drop_range)).toBe(true)
  })

  it.each(['card', 'limited', 'piece-1', 'piece-2-empty', 'piece-2'] as const)('%s: 선택 마커가 카드 위쪽 띠에 보이고 다른 마커·내 위치 점에 가리지 않는다', (id) => {
    const scene = buildMapScene(introContent, id)
    const { circles, badges, selected, userDot } = sceneGeometry(scene)
    expect(scene.poi).not.toBeNull()
    expect(selected).not.toBeNull()
    const sel = selected as Box
    expect(sel.x).toBeGreaterThanOrEqual(EDGE_PX)
    expect(sel.x + sel.w).toBeLessThanOrEqual(SCREEN.width - EDGE_PX)
    expect(sel.y).toBeGreaterThanOrEqual(TOP_BAR_PX)
    expect(sel.y + sel.h).toBeLessThanOrEqual(CARD_TOP_PX - 8)
    for (const other of [...circles.filter((c) => c !== sel), ...badges, userDot]) expect(overlap(sel, other)).toBe(false)
    // 카드는 드랍 범위 안 장소만 연다. 선택한 장소가 범위 안이다
    const poi = scene.fixtures.drops.pois.find((p) => p.id === scene.poi!.id)!
    expect(poi.in_drop_range).toBe(true)
    expect(distanceMeters(scene.map.user.latitude, scene.map.user.longitude, poi.latitude, poi.longitude)).toBeLessThan(500)
  })

  it('지도 위 장소 카드는 지도 없는 장소 카드와 같은 장소·드랍 아이템 배지를 쓴다(시나리오 D·B)', () => {
    const variants = scenarioPoiVariants()
    expect(variants.limited.place).toBe('광화문역')
    expect(variants.limited.pieces.map((p) => p.name)).toEqual([d.intro.scenarioD.limitedBadge.name])
    expect(variants['piece-1'].place).toBe(d.intro.scenarioB.places[0])
    expect(variants['piece-2-empty'].place).toBe(d.intro.scenarioB.places[1])
    for (const id of ['limited', 'piece-1', 'piece-2-empty', 'piece-2'] as const) {
      const scene = buildMapScene(introContent, id)
      const poi = scene.fixtures.drops.pois.find((p) => p.id === scene.poi!.id)!
      expect(poi.name).toBe(variants[id].place)
      expect(scene.fixtures.poiDrops.drops).toHaveLength(variants[id].pieces.length)
      expect(scene.fixtures.poiDrops.drops.map((x) => x.badge_name)).toEqual(variants[id].pieces.map((p) => p.name))
    }
  })

  it('card: 가장 가까운 드랍 지점의 카드가 열린다', () => {
    const scene = buildMapScene(introContent, 'card')
    expect(scene.poi?.id).toBe(scene.fixtures.drops.pois[0].id)
    expect(scene.fixtures.drops.pois[0].in_drop_range).toBe(true)
  })

  it('같은 입력이면 같은 장면이다(캡처가 매번 결정적이다)', () => {
    for (const id of MAP_SCENE_IDS) {
      const a = buildMapScene(introContent, id)
      const b = buildMapScene(introContent, id)
      expect(a.map).toEqual(b.map)
      expect(a.fixtures.drops).toEqual(b.fixtures.drops)
      expect(a.fixtures.checkinBadges).toEqual(b.fixtures.checkinBadges)
    }
  })
})

describe('지도 이미지 교체', () => {
  it('이미지 파일이 있고, 장면·대체 모듈 코드에는 이미지의 지명·좌표가 없다', () => {
    expect(fs.existsSync(path.join(webRoot, 'public', MAP_IMAGE_SRC))).toBe(true)
    for (const file of ['src/lib/introCapture/fakeNaverMaps.ts', 'src/lib/introCapture/mapScenes.ts']) {
      const code = read(file).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
      for (const name of ['용산', '동작', '이촌', '한강', '804', '1558']) expect(code).not.toContain(name)
    }
  })
})

describe('캡처 스크립트 계약', () => {
  const targets = config.targets as Array<{ id: string; screen: string; map?: boolean; fakeMap?: boolean; waitFor?: string | string[]; boxes?: Record<string, string> }>
  const mapTargets = targets.filter((t) => t.fakeMap)

  it('지도 캡처 7장이 targets.json에 있고, 네이버 스크립트 허용(map: true)은 더 없다', () => {
    expect(mapTargets.map((t) => t.id).sort()).toEqual(Object.values(MAP_SCENE_CAPTURE_IDS).sort())
    expect(targets.filter((t) => t.map === true)).toEqual([])
  })

  it('화면 주소의 ?v=가 장면 id와 맞는다', () => {
    for (const [scene, captureId] of Object.entries(MAP_SCENE_CAPTURE_IDS)) {
      const t = mapTargets.find((x) => x.id === captureId)!
      expect(t.screen).toBe(scene === 'map' ? 'checkin' : `checkin?v=${scene}`)
    }
  })

  it('이미지 decode 뒤의 «준비됨» 표식을 기다린 뒤에 찍는다', () => {
    for (const t of mapTargets) expect([t.waitFor ?? []].flat()).toContain("[data-fake-map-ready='true']")
    expect(read('src/lib/introCapture/fakeNaverMaps.ts')).toContain('decode()')
  })

  it('장소 카드 장면은 지도 없는 장소 카드와 같은 좌표 이름을 meta에 적는다', () => {
    const boxes = (id: string) => Object.keys(targets.find((t) => t.id === id)!.boxes ?? {}).sort()
    expect(boxes('checkin-map')).toEqual(['checkinMarker'])
    for (const id of ['map-poi-limited', 'map-poi-piece-1', 'map-poi-piece-2']) expect(boxes(id)).toEqual(['poiPickupButton', 'poiPieceRow'])
    expect(boxes('map-poi-piece-2-empty')).toEqual(['poiPieceRow'])
  })

  it('지도 장면은 개발 서버 밖으로 나가는 요청을 실패로 보고, 쓰기·/api 요청 막기는 그대로다', () => {
    const source = read('scripts/intro-capture/capture.mjs')
    expect(source).toContain('externalRequests')
    expect(source).toContain("'**/api/**'")
    expect(source).not.toContain('target.map')
  })
})

describe('번들 경계: 대체 지도 모듈은 서비스·/intro 번들에 들어가지 않는다', () => {
  const srcRoot = path.join(webRoot, 'src')
  const exts = ['.ts', '.tsx', '/index.ts', '/index.tsx']

  function listFiles(dir: string, out: string[] = []): string[] {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) listFiles(full, out)
      else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full)
    }
    return out
  }

  function resolveImport(from: string, spec: string): string | null {
    let base: string
    if (spec.startsWith('@/')) base = path.join(srcRoot, spec.slice(2))
    else if (spec.startsWith('.')) base = path.resolve(path.dirname(from), spec)
    else return null
    for (const ext of ['', ...exts]) {
      const candidate = base + ext
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate
    }
    return null
  }

  const importRe = /(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)|import\s*['"]([^'"]+)['"]/g
  const isTestOrStory = (f: string) => /(__tests__|\.test\.|\.stories\.)/.test(f)
  const all = listFiles(srcRoot).filter((f) => !isTestOrStory(f))
  const fake = path.join(srcRoot, 'lib/introCapture/fakeNaverMaps.ts')

  const imports = new Map<string, string[]>()
  for (const file of all) {
    const text = fs.readFileSync(file, 'utf8')
    const deps: string[] = []
    for (const m of text.matchAll(importRe)) {
      const resolved = resolveImport(file, m[1] ?? m[2] ?? m[3])
      if (resolved) deps.push(resolved)
    }
    imports.set(file, deps)
  }

  function reachable(starts: string[]): Set<string> {
    const seen = new Set<string>()
    const stack = [...starts]
    while (stack.length > 0) {
      const file = stack.pop()!
      if (seen.has(file)) continue
      seen.add(file)
      for (const dep of imports.get(file) ?? []) if (!seen.has(dep)) stack.push(dep)
    }
    return seen
  }

  it('대체 모듈을 불러오는 곳은 캡처 경로의 클라이언트 부품 하나뿐이다', () => {
    const importers = all.filter((f) => imports.get(f)!.includes(fake)).map((f) => path.relative(srcRoot, f))
    expect(importers).toEqual(['lib/introCapture/CaptureClientParts.tsx'])
  })

  it('캡처 경로 밖(서비스 화면·/intro·어드민 등)에서 출발한 import 그래프가 대체 모듈에 닿지 않는다', () => {
    const captureRoutes = path.join(srcRoot, 'app/dev-sample') + path.sep
    const captureLib = path.join(srcRoot, 'lib/introCapture') + path.sep
    const roots = all.filter((f) => !f.startsWith(captureRoutes) && !f.startsWith(captureLib))
    expect(reachable(roots).has(fake)).toBe(false)
    // 그래프 읽기가 맞는지: 캡처 경로에서는 닿는다
    expect(reachable(all.filter((f) => f.startsWith(captureRoutes))).has(fake)).toBe(true)
  })
})
