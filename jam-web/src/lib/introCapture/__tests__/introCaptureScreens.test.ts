/**
 * /intro 메뉴 캡처 화면 props·고정 응답·좌표 읽기 (티켓 20261201_0030 C-2)
 * 실행: cd jam-web && npx vitest run src/lib/introCapture/__tests__/introCaptureScreens.test.ts
 */
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { introContent, pickTextFreeImages, type IntroContent } from '../content'
import { buildBadgesProps, buildInventoryProps, buildMissionsListProps, buildProfileProps } from '../buildProps'
import { buildApiFixtures, resolveApiFixture, setActiveFixtures } from '../apiFixtures'
import { blockCaptureSideEffects } from '../CaptureShell'
import {
  CAPTURE_IDS,
  captureAspect,
  captureMeta,
  parseCaptureMeta,
  targetRatio,
  validateCaptureMeta,
  type CaptureMeta,
} from '../captureMeta'
import { captureView, screenTextPx } from '../captureView'
import { CAMERA, CAPTURE_DEFAULT_TARGET, CAPTURE_MIN_TEXT_PX, CAPTURE_VIEWPORT_WIDTH, MENU_CAPTURE_ZOOM, MENU_PANEL_WIDTH, STAGE_HEIGHT, STAGE_WIDTH } from '@/components/intro/introConfig'

const webRoot = path.join(__dirname, '..', '..', '..', '..')

const sample: CaptureMeta = {
  version: 1,
  images: {
    'badges-collection': { width: 1170, height: 2532, targets: { 'badgesTab.collection': { x: 400, y: 300, w: 370, h: 120 } } },
  },
}

describe('캡처 좌표(meta) 읽기', () => {
  it('저장소에 있는 meta 파일은 스키마를 지킨다(캡처 전에는 images가 비어 있다)', () => {
    const raw = JSON.parse(fs.readFileSync(path.join(webRoot, 'public/intro/captures/targets.meta.json'), 'utf8'))
    expect(validateCaptureMeta(raw)).toEqual([])
    for (const id of Object.keys(raw.images)) expect(CAPTURE_IDS as readonly string[]).toContain(id)
  })

  it('meta·이미지가 없어도 던지지 않고 판 가운데 비율과 빈 판 틀 크기로 물러선다', () => {
    expect(parseCaptureMeta(null)).toEqual({ version: 1, images: {} })
    expect(parseCaptureMeta({ version: 2 })).toEqual({ version: 1, images: {} })
    expect(targetRatio('inventory-empty', 'inventoryEmptySlot', { version: 1, images: {} })).toEqual(CAPTURE_DEFAULT_TARGET)
    expect(captureAspect('today', { version: 1, images: {} })).toBeCloseTo(844 / 390)
    expect(captureMeta.version).toBe(1)
  })

  it('깨진 항목만 버리고 올바른 항목은 남긴다', () => {
    const mixed = { version: 1, images: { ...sample.images, today: { width: -1, height: 10, targets: {} } } }
    expect(validateCaptureMeta(mixed).length).toBeGreaterThan(0)
    expect(Object.keys(parseCaptureMeta(mixed).images)).toEqual(['badges-collection'])
  })

  it('상자 중심을 이미지 폭·높이로 나눈 비율을 돌려준다', () => {
    const r = targetRatio('badges-collection', 'badgesTab.collection', sample)
    expect(r.x).toBeCloseTo((400 + 185) / 1170)
    expect(r.y).toBeCloseTo((300 + 60) / 2532)
  })

  it('이미지 밖으로 나가는 상자는 위반이다', () => {
    const bad = { version: 1, images: { today: { width: 100, height: 100, targets: { checkinMarker: { x: 90, y: 0, w: 50, h: 10 } } } } }
    expect(validateCaptureMeta(bad)).toHaveLength(1)
  })
})

describe('판 창 안 캡처 위치', () => {
  const base = { winW: 430, winH: 426, aspect: 844 / 390, zoom: 1.25 }

  it('대상이 anchor 자리에 오고, 이미지가 창을 항상 덮는다', () => {
    const v = captureView({ ...base, focus: { x: 0.5, y: 0.5 }, anchor: { x: 0.5, y: 0.5 } })
    const p = v.at({ x: 0.5, y: 0.5 })
    expect(p.x).toBeCloseTo(215)
    expect(p.y).toBeCloseTo(213)
    const edge = captureView({ ...base, focus: { x: 0, y: 0 }, anchor: { x: 0.5, y: 0.5 } })
    expect(edge.tx).toBe(0)
    expect(edge.ty).toBe(0)
  })

  it('긴 캡처는 최대 스크롤까지만 위로 넘어간다', () => {
    const v = captureView({ ...base, aspect: 3, focus: { x: 0.5, y: 0 }, anchor: { x: 0.5, y: 0 }, scrollY: 99999 })
    expect(v.ty).toBeCloseTo(-v.maxScroll)
    expect(v.maxScroll).toBeCloseTo(430 * 1.25 * 3 - 426)
  })

  it('점 좌표는 meta 비율에서만 나온다(대상 요소 위)', () => {
    const v = captureView({ ...base, focus: targetRatio('badges-collection', 'badgesTab.collection', sample), anchor: { x: 0.5, y: 0.4 } })
    const at = v.at(targetRatio('badges-collection', 'badgesTab.collection', sample))
    expect(at.x).toBeGreaterThan(0)
    expect(at.x).toBeLessThan(430)
  })
})

describe('가로 휴대폰(844×390) 글자 크기', () => {
  const stageToScreen = Math.min(844 / STAGE_WIDTH, 390 / STAGE_HEIGHT)
  const panelScale = MENU_PANEL_WIDTH / CAPTURE_VIEWPORT_WIDTH

  it('중경 ⑦~⑪: 판 안 가장 작은 글자가 화면 기준 12px 이상이다', () => {
    expect(screenTextPx(CAPTURE_MIN_TEXT_PX, panelScale, MENU_CAPTURE_ZOOM, CAMERA.mid.scale) * stageToScreen).toBeGreaterThanOrEqual(12)
  })

  it('근경 ⑫: 확대 없이도 12px 이상이다', () => {
    expect(screenTextPx(CAPTURE_MIN_TEXT_PX, panelScale, 1, CAMERA.near.scale) * stageToScreen).toBeGreaterThanOrEqual(12)
  })
})

describe('새 캡처 화면 props에 유저 정보가 없다', () => {
  it('배지: 레드 면(Mystic)이 없고 유저 열이 없다', () => {
    const props = buildBadgesProps(introContent)
    const all = [...props.badges.map((b) => b.badge), ...props.checkinBadges.map((b) => b.badge)]
    expect(all.length).toBeGreaterThan(0)
    for (const badge of all) expect(badge.rarity).not.toBe('mystic')
    expect(JSON.stringify(props)).not.toMatch(/"(email|avatar_url|username|user_id)"/)
    expect(props.badges.every((b) => b.earned.id.startsWith('demo-'))).toBe(true)
  })

  it('배지 컬렉션 탭: 내보낸 컬렉션이 있으면 진행 중 카드가 나온다(비어 있지 않다)', () => {
    const content: IntroContent = {
      ...introContent,
      itemBooks: Array.from({ length: 8 }, (_, i) => ({ id: `book-${i}`, name: `컬렉션 ${i}`, image_url: `https://example.com/${i}.webp` })),
    }
    const props = buildBadgesProps(content)
    expect(props.itemBooks.length).toBe(6)
    expect(props.itemBookProgress).toHaveLength(6)
    for (const p of props.itemBookProgress) {
      expect(p.completed).toBe(false)
      expect(p.owned).toBeLessThan(p.total)
      expect(p.rarities).not.toContain('mystic')
    }
    expect(buildBadgesProps({ ...introContent, itemBooks: undefined }).itemBooks).toEqual([])
  })

  it('미션 목록 표지는 글자 없는 컨텐츠 이미지다(구운 글자 비침 방지)', () => {
    const textFree = pickTextFreeImages(introContent)
    const props = buildMissionsListProps(introContent)
    if (textFree.length === 0) return
    for (const m of props.ongoing) expect(textFree).toContain(m.image_url)
  })

  it('미션 목록: 참가·완료 표시와 배지 보상 행이 없다', () => {
    const props = buildMissionsListProps(introContent)
    expect(props.ongoing.length).toBeGreaterThan(0)
    expect(props.ongoing[0].title).toBe('푸드트럭 네 번 만나기')
    for (const m of props.ongoing) {
      expect(m.joined || m.done || m.locked).toBe(false)
      expect(m.reward_badge_ids).toEqual([])
    }
    expect(props.rewardBadgeNames).toEqual({})
  })

  it('인벤토리: 빈 칸 하나가 채워지면 사용 칸이 1 오른다', () => {
    const now = new Date('2026-12-01T12:00:00+09:00')
    const empty = buildInventoryProps(introContent, 0, now)
    const filled = buildInventoryProps(introContent, 1, now)
    expect(filled.usedSlots).toBe(empty.usedSlots + 1)
    expect(filled.items.slice(0, empty.items.length)).toEqual(empty.items)
    for (const item of filled.items) expect(item.badgeRarity).not.toBe('mystic')
  })

  it('프로필: 다른 유저 프로필 화면이고 트라이브·챕터 줄 값이 있다', () => {
    const props = buildProfileProps(introContent)
    expect(props.isOwnProfile).toBe(false)
    expect(props.publicChapter?.chapterNo).toBe(3)
    expect(props.username).toBe('demo_runner')
    expect(props.profile?.avatar_url).toBeNull()
  })

  it('프로필: 데모 유저가 획득한 배지(내보낸 컨텐츠, Mystic 제외)가 있다', () => {
    const props = buildProfileProps(introContent)
    expect(props.feedItems.length).toBeGreaterThan(0)
    for (const item of props.feedItems) {
      expect(item.event_type).toBe('badge_earned')
      expect((item.metadata as Record<string, unknown>).rarity).not.toBe('mystic')
      expect((item.metadata as Record<string, unknown>).badge_image_url).toBeTruthy()
    }
  })
})

describe('고정 응답과 동작 막기', () => {
  const fixtures = buildApiFixtures(introContent)

  it('체크인 마커·장소 카드용 고정 응답을 만든다: 가까운 앞쪽 지점이 반경 안이고 유저 이름이 없다', () => {
    expect(fixtures.drops.pois.length).toBeGreaterThan(0)
    expect(fixtures.drops.pois[0].in_drop_range).toBe(true)
    expect(fixtures.checkinBadges.pois.every((p) => p.earned)).toBe(true)
    expect(JSON.stringify(fixtures)).not.toMatch(/username|user_id|email/)
  })

  it('장소 카드: 드랍된 아이템 배지가 몇 개 있고 드랍한 이름은 가공한 데모 닉네임이다', () => {
    const drops = fixtures.poiDrops.drops
    expect(drops.length).toBeGreaterThan(0)
    for (const drop of drops) {
      expect(drop.dropper_name).toMatch(/^잼러너[A-Z]$/)
      expect(drop.badge_rarity).not.toBe('mystic')
      expect(drop.badge_image_url).toBeTruthy()
    }
  })

  it('GET 경로 4개만 고정 응답이 있고 나머지는 없다', () => {
    expect(resolveApiFixture('/api/drops', fixtures)).toBe(fixtures.drops)
    expect(resolveApiFixture('/api/checkin-badges', fixtures)).toBe(fixtures.checkinBadges)
    expect(resolveApiFixture('/api/drops/poi/abc', fixtures)).toBe(fixtures.poiDrops)
    expect(resolveApiFixture('/api/inventory/items', fixtures)).toBe(fixtures.inventoryItems)
    expect(resolveApiFixture('/api/poi-views', fixtures)).toBeUndefined()
    expect(resolveApiFixture('/api/drops', null)).toBeUndefined()
  })

  it('고정 응답은 GET에만 돌려주고 쓰기 요청과 다른 경로는 거절한다', async () => {
    setActiveFixtures(fixtures)
    const original = vi.fn().mockResolvedValue('ok')
    const target = { fetch: original as unknown as typeof fetch, gtag: undefined as unknown, navigator: { sendBeacon: undefined as unknown } }
    blockCaptureSideEffects(target)
    const res = await target.fetch('/api/drops?lat=37.5&lng=127.0')
    expect(await res.json()).toEqual(fixtures.drops)
    await expect(target.fetch('/api/drops', { method: 'POST' })).rejects.toThrow()
    await expect(target.fetch('/api/poi-views', { method: 'POST', body: '{}' })).rejects.toThrow()
    await expect(target.fetch('/api/missions/x/join')).rejects.toThrow()
    expect(original).not.toHaveBeenCalled()
    setActiveFixtures(null)
  })
})

describe('캡처 스크립트', () => {
  const source = fs.readFileSync(path.join(webRoot, 'scripts/intro-capture/capture.mjs'), 'utf8')
  const config = JSON.parse(fs.readFileSync(path.join(webRoot, 'scripts/intro-capture/targets.json'), 'utf8'))

  it('브라우저 채널 인자와 도움말을 받는다', () => {
    expect(source).toContain('--channel')
    expect(source).toContain('--help')
  })

  it('meta에 남기는 id는 모두 알려진 캡처 id이고 12장이 빠짐없이 있다', () => {
    const recorded = config.targets.filter((t: { meta?: boolean }) => t.meta !== false).map((t: { id: string }) => t.id)
    expect([...recorded].sort()).toEqual([...CAPTURE_IDS].sort())
  })

  it('요소 상자 이름은 알려진 대상 이름이다', () => {
    const names = new Set(config.targets.flatMap((t: { boxes?: Record<string, string> }) => Object.keys(t.boxes ?? {})))
    expect([...names].sort()).toEqual(['badgesTab.activity', 'badgesTab.checkin', 'badgesTab.collection', 'checkinMarker', 'inventoryEmptySlot', 'profileTribeLine'])
  })

  it('체크인 마커 선택자는 실제 마커 HTML(공백 없는 style 문자열)에 맞는다', () => {
    const mapSource = fs.readFileSync(path.join(webRoot, 'src/components/map/MapView.tsx'), 'utf8')
    expect(mapSource).toContain('border-radius:50%')
    expect(mapSource).toContain('var(--map-drop-marker-active)')
    const checkin = config.targets.find((t: { id: string }) => t.id === 'checkin-map')
    expect(checkin.waitFor).toContain("border-radius:50%")
    expect(checkin.boxes.checkinMarker).toContain('map-drop-marker-active')
  })

  it('쓰기 요청과 /api 요청은 막는다', () => {
    expect(source).toContain("'**/api/**'")
    expect(source).toContain('route.abort()')
  })
})
