/**
 * /intro 메뉴 캡처 화면 props·고정 응답·좌표 읽기 (티켓 20261201_0030 C-2)
 * 실행: cd jam-web && npx vitest run src/lib/introCapture/__tests__/introCaptureScreens.test.ts
 */
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { introContent, pickTextFreeImages, type IntroContent } from '../content'
import { d } from '@/lib/i18n'
import {
  buildBadgesProps,
  buildCollectionProps,
  buildGaugeChapter,
  buildInventoryProps,
  buildMissionsListProps,
  buildNewsItems,
  buildNewsProps,
  buildPoiCardProps,
  buildProfileProps,
  buildRevealItems,
  buildTodayProps,
} from '../buildProps'
import { buildDemoChapter, DEMO_CHAPTER_NO, DEMO_LOCATION } from '../demoUser'
import { buildScenarioMission, findItemBadge, SCENARIO_COLLECTION_BOOK_ID, SCENARIO_FEED_TITLE, SCENARIO_FOOD_PLACE, SCENARIO_LIMITED_BOOK_ID } from '../scenario'
import { buildApiFixtures, DEMO_DROPPER_NAMES, resolveApiFixture, setActiveFixtures } from '../apiFixtures'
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

  it('사람 이름(드랍 닉네임·이름표)은 모두 한글 3글자 가상 이름이다', () => {
    const names = [...DEMO_DROPPER_NAMES, ...Object.values(d.intro.philosophy.people), ...Object.values(d.intro.scenarioA.people)]
    expect(names).toHaveLength(4 + 2 + 2)
    for (const name of names) expect(name).toMatch(/^[가-힣]{3}$/)
  })

  it('장소 카드: 드랍된 아이템 배지가 몇 개 있고 드랍한 이름은 가공한 데모 닉네임이다', () => {
    const drops = fixtures.poiDrops.drops
    expect(drops.length).toBeGreaterThan(0)
    for (const drop of drops) {
      expect(DEMO_DROPPER_NAMES).toContain(drop.dropper_name)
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

describe('시나리오 D·B 캡처 화면 props (티켓 20261201_0201)', () => {
  const now = new Date('2026-12-01T12:00:00+09:00')
  // 내보내기 조회 결과 모양의 고정 입력(프로덕션 읽기 전용 조회 2026-12-01 기준 이름·컬렉션·등급 짝)
  const badge = (id: string, name: string, type: string, rarity: string, bookId: string | null, url: string) =>
    ({ id, name, type, rarity, level: null, family_key: null, image_url: url, sort_order: 0, item_book_id: bookId }) as IntroContent['badges'][number]
  const fixture: IntroContent = {
    exportedAt: null,
    itemBooks: [
      { id: SCENARIO_COLLECTION_BOOK_ID, name: '무명을 쫓는 야식가들', image_url: '/books/night.webp', cover_params: { bgHex: '#f31cb5' } },
      { id: SCENARIO_LIMITED_BOOK_ID, name: '시장 골목의 전설', image_url: '/books/market.webp' },
    ],
    badges: [
      badge('checkin-gwanghwamun', '광화문역', 'checkin', 'common', null, '/checkin/gwanghwamun.png'),
      // 다른 컬렉션·다른 등급의 같은 이름 행이 먼저 와도 골라지지 않아야 한다
      ...d.intro.scenarioB.pieces.flatMap((n, i) => [
        badge(`other-${i}`, n, 'item', 'common', 'other-book', `/other/${n}.png`),
        badge(`mystic-${i}`, n, 'item', 'mystic', SCENARIO_COLLECTION_BOOK_ID, `/mystic/${n}.png`),
        badge(`rare-${i}`, n, 'item', 'rare', SCENARIO_COLLECTION_BOOK_ID, `/rare/${n}.png`),
      ]),
      badge('limited-mystic', '남은 순대', 'item', 'mystic', SCENARIO_LIMITED_BOOK_ID, '/limited/mystic.png'),
      badge('limited-rare', '남은 순대', 'item', 'rare', SCENARIO_LIMITED_BOOK_ID, '/limited/rare.png'),
    ],
    pois: [
      { id: 'poi-gwanghwamun', name: '광화문역', latitude: 37.5716645, longitude: 126.976503, category: 'train_subway', linked_badge_id: 'checkin-gwanghwamun' },
      { id: 'poi-seoulforest', name: '서울숲역', latitude: 37.5436539, longitude: 127.0446899, category: 'train_subway', linked_badge_id: null },
      { id: 'poi-ttukseom', name: '뚝섬역', latitude: 37.5472058, longitude: 127.0474047, category: 'train_subway', linked_badge_id: null },
    ],
    tribes: [],
    missions: [],
    todayCards: [],
  }

  it('챕터 게이지: 시작은 투데이 기본 화면의 챕터와 같고, 가득 뒤는 그다음 챕터다', () => {
    const base = buildDemoChapter(null)
    expect(buildGaugeChapter('start', null)).toEqual(base)
    expect(buildGaugeChapter('full', null)).toMatchObject({ chapterNo: DEMO_CHAPTER_NO, chapterJam: 1000, requiredJam: 1000 })
    expect(buildGaugeChapter('next', null)).toMatchObject({ chapterNo: DEMO_CHAPTER_NO + 1, nextChapterNo: DEMO_CHAPTER_NO + 2 })
    expect(buildTodayProps(introContent).chapter).toMatchObject({ chapterNo: DEMO_CHAPTER_NO, chapterJam: 420, requiredJam: 1000 })
    expect((buildGaugeChapter('risen', null) as { chapterJam: number }).chapterJam).toBeGreaterThan(420)
  })

  it('소식: n개가 쌓이고 최신이 위, 유저 정보가 없다', () => {
    const rows = d.intro.scenarioD.newsRows
    const items = buildNewsItems(rows, 3, now)
    expect(items.map((i) => (i.payload as { title: string }).title)).toEqual([rows[2], rows[1], rows[0]])
    expect(items[0].updatedAt > items[2].updatedAt).toBe(true)
    expect(JSON.stringify(items)).not.toMatch(/email|avatar_url|user_id/)
    expect(buildNewsProps(rows, 4, now).initialItems).toHaveLength(4)
  })

  it('컬렉션 상세: 컬렉션 행의 이름·표지와 RARE 배지 행의 이름·그림 짝이 칸 순서대로 들어가고 Mystic이 없다', () => {
    const six = buildCollectionProps(fixture, d.intro.scenarioB.collectionName, d.intro.scenarioB.pieces, 6, now)
    expect(six.name).toBe('무명을 쫓는 야식가들')
    expect(six.imageUrl).toBe('/books/night.webp')
    // 티켓색은 실제 페이지처럼 표지 배경색에서 정한다(무작위 팔레트로 레드가 나오지 않게)
    expect(six.coverBgHex).toBe('#f31cb5')
    expect(six.slots).toHaveLength(9)
    expect(six.slots.filter((s) => s.slot).length).toBe(6)
    // 같은 이름의 다른 등급·다른 컬렉션 행이 섞이지 않는다
    expect(six.slots.map((s) => s.badge.image_url)).toEqual(d.intro.scenarioB.pieces.map((n) => `/rare/${n}.png`))
    expect(six.slots.map((s) => s.badge.name)).toEqual([...d.intro.scenarioB.pieces])
    for (const slot of six.slots) expect(slot.badge.rarity).toBe('rare')
    expect(buildCollectionProps(fixture, 'x', [], 9, now).slots.every((s) => s.slot)).toBe(true)
  })

  it('컬렉션 상세: 배지 행이 없으면 다른 그림을 끌어오지 않고 그림 없이 이름만 둔다', () => {
    const empty = buildCollectionProps({ ...fixture, badges: [], itemBooks: [] }, d.intro.scenarioB.collectionName, d.intro.scenarioB.pieces, 6, now)
    expect(empty.name).toBe(d.intro.scenarioB.collectionName)
    expect(empty.imageUrl).toBeNull()
    expect(empty.coverBgHex).toBeNull()
    expect(empty.slots.every((s) => s.badge.image_url === null)).toBe(true)
  })

  it('장소 카드: 드랍 배지는 실제 행의 이름·그림 짝이고 드랍한 이름은 데모 닉네임이다', () => {
    const b = d.intro.scenarioB
    const props = buildPoiCardProps(fixture, b.places[1], [{ name: b.pieces[6], bookId: SCENARIO_COLLECTION_BOOK_ID, rarities: ['rare'] }], now)
    expect(props.poi.name).toBe('뚝섬역')
    expect(props.poi.latitude).toBeCloseTo(37.5472058)
    expect(props.drops.map((x) => [x.badge_name, x.badge_image_url])).toEqual([[b.pieces[6], `/rare/${b.pieces[6]}.png`]])
    for (const drop of props.drops) expect(DEMO_DROPPER_NAMES).toContain(drop.dropper_name)
    expect(buildPoiCardProps(fixture, '빈 곳', [], now).drops).toEqual([])
  })

  it('장소 카드: 한정 아이템 배지는 «시장 골목의 전설»의 RARE 행이고 Mystic은 고르지 않는다', () => {
    const l = d.intro.scenarioD.limitedBadge
    const props = buildPoiCardProps(fixture, d.intro.scenarioD.checkinBadge.name, [{ name: l.name, bookId: SCENARIO_LIMITED_BOOK_ID }], now)
    expect(props.drops[0]).toMatchObject({ badge_name: '남은 순대', badge_rarity: 'rare', badge_image_url: '/limited/rare.png' })
    expect(findItemBadge(fixture, SCENARIO_LIMITED_BOOK_ID, l.name, ['mystic'])).toBeNull()
  })

  it('획득 연출: 장소의 linked_badge_id 행에서 이름·그림·등급이 함께 나온다', () => {
    const c = d.intro.scenarioD.checkinBadge
    const items = buildRevealItems(fixture, c.name, c.description)
    expect(items).toHaveLength(1)
    expect(items[0]).toMatchObject({ id: 'checkin-gwanghwamun', name: '광화문역', imageUrl: '/checkin/gwanghwamun.png', rarity: 'common' })
  })

  it('획득 연출: linked_badge_id가 없으면 같은 이름의 체크인 배지 행을 쓰고, 행이 없으면 그림 없이 이름만 둔다', () => {
    const noLink = { ...fixture, pois: fixture.pois.map((p) => ({ ...p, linked_badge_id: null })) }
    expect(buildRevealItems(noLink, '광화문역', 'x')[0].imageUrl).toBe('/checkin/gwanghwamun.png')
    expect(buildRevealItems({ ...fixture, badges: [] }, '광화문역', 'x')[0]).toMatchObject({ name: '광화문역', imageUrl: null })
  })

  it('시나리오 장소 이름이 시나리오 값·문구·위치와 모두 같다', () => {
    expect(SCENARIO_FOOD_PLACE).toBe(d.intro.scenarioD.checkinBadge.name)
    expect(SCENARIO_FEED_TITLE).toContain(SCENARIO_FOOD_PLACE)
    expect(d.intro.scenarioD.passPhrase).toContain(SCENARIO_FOOD_PLACE)
    expect(buildScenarioMission(fixture).description).toContain(SCENARIO_FOOD_PLACE)
    const poi = fixture.pois.find((p) => p.name === SCENARIO_FOOD_PLACE)
    expect(DEMO_LOCATION.latitude).toBeCloseTo(poi!.latitude, 4)
    expect(DEMO_LOCATION.longitude).toBeCloseTo(poi!.longitude, 4)
  })
})

describe('동기화 진행 중 화면의 동작 막기', () => {
  it('syncHang이면 동기화 요청이 나가지 않고 응답이 오지 않으며, 아니면 거절한다', async () => {
    const original = vi.fn()
    const target = { fetch: original as unknown as typeof fetch, gtag: undefined as unknown, navigator: { sendBeacon: undefined as unknown } }
    blockCaptureSideEffects(target)
    setActiveFixtures({ ...buildApiFixtures(introContent), syncHang: true })
    const pending = target.fetch('/api/strava/sync', { method: 'POST' })
    expect(await Promise.race([pending.then(() => 'done'), new Promise((r) => setTimeout(() => r('pending'), 30))])).toBe('pending')
    setActiveFixtures(buildApiFixtures(introContent))
    await expect(target.fetch('/api/strava/sync', { method: 'POST' })).rejects.toThrow()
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

  it('meta에 남기는 id는 모두 알려진 캡처 id이고 빠짐없이 있다(지도 7장도 capture.mjs가 만든다)', () => {
    const recorded = config.targets.filter((t: { meta?: boolean }) => t.meta !== false).map((t: { id: string }) => t.id)
    expect([...recorded].sort()).toEqual([...(CAPTURE_IDS as readonly string[])].sort())
  })

  it('요소 상자 이름은 알려진 대상 이름이다', () => {
    const names = new Set(config.targets.flatMap((t: { boxes?: Record<string, string> }) => Object.keys(t.boxes ?? {})))
    expect([...names].sort()).toEqual(
      ['badgesTab.activity', 'badgesTab.checkin', 'badgesTab.collection', 'chapterGauge', 'checkinMarker', 'collectionGrid', 'combineRecipeRow', 'combineSlotGrid', 'inventoryEmptySlot', 'missionJoinButton', 'mixButton', 'newsTopRow', 'poiDropCandidate', 'poiPickupButton', 'poiPieceRow', 'poiSerial', 'poiSheetButton', 'profileTribeLine', 'syncButton', 'todayFeedCard', 'todayStatusLeft', 'feedList', 'feedRow1', 'feedRow3', 'tribeList'].sort(),
    )
  })

  it('체크인 마커 선택자는 실제 마커 HTML(공백 없는 style 문자열)에 맞는다', () => {
    const mapSource = fs.readFileSync(path.join(webRoot, 'src/components/map/MapView.tsx'), 'utf8')
    expect(mapSource).toContain('border-radius:50%')
    expect(mapSource).toContain('var(--map-drop-marker-active)')
    const checkin = config.targets.find((t: { id: string }) => t.id === 'checkin-map')
    expect([checkin.waitFor].flat().join(' ')).toContain("border-radius:50%")
    expect(checkin.boxes.checkinMarker).toContain('map-drop-marker-active')
  })

  it('쓰기 요청과 /api 요청은 막는다', () => {
    expect(source).toContain("'**/api/**'")
    expect(source).toContain('route.abort()')
  })
})
