/**
 * 철학 마디 ③④⑤ 캡처 화면 props (티켓 20261201_1446 C-5b)
 * 입력은 내보내기 조회 결과 모양의 고정 값이다(content.json이 없어도 통과한다). 실제 content.json·캡처 meta가 있으면 그 값도 맞춰 본다.
 * 실행: cd jam-web && npx vitest run src/lib/introCapture/__tests__/introCapturePhilosophy.test.ts
 */
import fs from 'node:fs'
import path from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import TodayStatusStrip from '@/app/(main)/TodayStatusStrip'
import { eventLabelText, feedImageOf, feedTitle } from '@/app/(main)/FeedSection'
import { d } from '@/lib/i18n'
import { CAPTURE_VIEWPORT_WIDTH, MENU_MID_PANEL_HEIGHT, MENU_PANEL_WIDTH, PHILOSOPHY_FEED_ANCHOR, PHILOSOPHY_FEED_MAX_CLIP_PX, PHILOSOPHY_FEED_ZOOM, PHILOSOPHY_TRIBE_WIDTH } from '@/components/intro/introConfig'
import { introContent, type ExportedBadge, type IntroContent } from '../content'
import { buildFeedProps, buildStravaTodayProps, buildTribeOptions, buildTribeProps, FEED_FRIEND_IDS } from '../buildProps'
import { DEMO_TOP_NAV, DEMO_TOP_NAV_NO_STRAVA } from '../demoUser'
import { FEED_BADGE_IDS, pickFeedBadge, SCENARIO_A_BOOK_ID, SCENARIO_A_MISSION_ID, SCENARIO_A_POI_IDS } from '../scenario'
import { CAPTURE_IDS, captureMeta, targetRect } from '../captureMeta'
import { TribeCapture } from '../CaptureScreens'
import { CaptureTribeStep } from '../CaptureClientParts'

const badge = (id: string, name: string, type: string, rarity: string, over: Partial<ExportedBadge> = {}): ExportedBadge => ({
  id,
  name,
  type,
  rarity: rarity as ExportedBadge['rarity'],
  level: null,
  family_key: null,
  image_url: `/img/${id}.webp`,
  sort_order: 0,
  ...over,
})
const tribe = (id: string, name: string, sort_order: number) => ({ id, name, name_en: null, tagline: `${name} 소개`, image_url: null, sort_order })
const itemName = d.intro.scenarioA.itemName

const fixture: IntroContent = {
  exportedAt: null,
  badges: [
    badge('x-rare-first', '다른 레어', 'activity', 'rare', { sort_order: 1 }),
    badge(FEED_BADGE_IDS.rare, '실제 레어', 'activity', 'rare', { sort_order: 5 }),
    badge(FEED_BADGE_IDS.epic, '실제 에픽', 'activity', 'epic', { sort_order: 5 }),
    badge('mystic-1', '미스틱 활동', 'activity', 'mystic'),
    badge('item-1', itemName, 'item', 'rare', { item_book_id: SCENARIO_A_BOOK_ID }),
  ],
  pois: [{ id: SCENARIO_A_POI_IDS[0], name: '실제 장소', latitude: 37, longitude: 127, category: 'mountain' }],
  tribes: [tribe('t-b', '둘째', 0), tribe('t-a', '첫째', 0), tribe('t-c', '셋째', 1), tribe('t-d', '넷째', 2), tribe('t-e', '다섯째', 3)],
  missions: [
    {
      id: SCENARIO_A_MISSION_ID,
      title: '실제 미션',
      description: null,
      mission_type: 'engine_condition',
      condition_json: null,
      reward_points: 10,
      reward_badge_ids: [],
      image_url: '/img/mission.webp',
      starts_at: '2026-01-01T00:00:00Z',
      ends_at: null,
    },
  ],
  todayCards: [{ id: 'c1', template_type: 'mission_spotlight', feed_type: 'text_box', title: '이번 시즌 최대 400P 미션', subtitle: null, description: null, cover_image_url: null, region_label: null }],
}

describe('③ Strava 미연동 투데이', () => {
  it('«진행» 칸은 실제 Strava 안내 칸이고 오른쪽은 신규 유저의 팔로잉 안내이며 푸드트럭이 없다', () => {
    const props = buildStravaTodayProps(fixture)
    expect(props.status.left.kind).toBe('strava_not_connected')
    expect(props.status.right.kind).toBe('no_following')
    expect(props.cards).toHaveLength(1)
    expect(JSON.stringify(props)).not.toMatch(/푸드트럭|파트너 브랜드|user_id|email|mystic/i)
  })

  it('실제 TodayStatusStrip이 «진행»과 «Strava 동기화하면 시작해요»를 그리고 서비스에 없는 카드 문구가 없다', () => {
    const { status } = buildStravaTodayProps(fixture)
    const html = renderToStaticMarkup(createElement(TodayStatusStrip, status))
    expect(html).toContain(d.todayStatus.myProgressLabel)
    expect(html).toContain(d.todayStatus.stravaCta)
    expect(html).not.toMatch(/연결하기|Strava를 연결해 주세요|운동 기록이 자동으로/)
    expect(html).not.toMatch(/href="\/api/)
  })

  it('상단 바는 이 화면만 미연동이고 다른 캡처의 상단 바는 연동 그대로다', () => {
    expect(DEMO_TOP_NAV_NO_STRAVA.stravaState).toBe('none')
    expect(DEMO_TOP_NAV.stravaState).toBe('connected')
    expect({ ...DEMO_TOP_NAV_NO_STRAVA, stravaState: 'connected' }).toEqual(DEMO_TOP_NAV)
  })
})

describe('④ 친구 활동 피드 행', () => {
  const props = buildFeedProps(fixture, new Date('2026-12-01T00:00:00Z'))
  const types = props.feedItems.map((f) => f.event_type)

  it('배지 획득 · 미션 완료 · 배지 획득 · 아이템 픽업 순이다', () => {
    expect(types).toEqual(['badge_earned', 'mission_completed', 'badge_earned', 'item_picked_up'])
    expect(props.feedItems.map((f) => eventLabelText(f))).toEqual([d.feed.eventBadgeEarned, d.feed.eventMissionCompleted, d.feed.eventBadgeEarned, d.feed.eventItemPickedUp])
  })

  it('배지 이름·그림·등급이 배지 한 행에서 오고 Rare·Epic이다', () => {
    const [rare, , epic] = props.feedItems
    expect(rare.metadata).toMatchObject({ badge_id: FEED_BADGE_IDS.rare, badge_name: '실제 레어', badge_image_url: `/img/${FEED_BADGE_IDS.rare}.webp`, rarity: 'rare' })
    expect(epic.metadata).toMatchObject({ badge_id: FEED_BADGE_IDS.epic, badge_name: '실제 에픽', badge_image_url: `/img/${FEED_BADGE_IDS.epic}.webp`, rarity: 'epic' })
    expect(feedTitle(rare)).toBe('실제 레어')
    expect(feedImageOf(rare.metadata as Record<string, unknown>)).toBe(`/img/${FEED_BADGE_IDS.rare}.webp`)
  })

  it('미션은 실제 미션 행의 제목·보상·표지이고 픽업 장소는 실제 장소 행의 이름이다', () => {
    const [, mission, , picked] = props.feedItems
    expect(mission.metadata).toMatchObject({ mission_id: SCENARIO_A_MISSION_ID, mission_title: '실제 미션', reward_points: 10, mission_image_url: '/img/mission.webp' })
    expect(feedTitle(mission)).toBe('실제 미션')
    expect(picked.metadata).toMatchObject({ badge_name: itemName, rarity: 'rare', poi_name: '실제 장소' })
  })

  it('Mystic·«받다»·«줍다»가 없고 실제 유저 정보 없이 가공 id만 쓴다', () => {
    expect(JSON.stringify(props)).not.toMatch(/mystic|미스틱|받|줍|email|username/i)
    expect(props.feedItems.map((f) => f.user_id)).toEqual(FEED_FRIEND_IDS.slice(0, 4))
    for (const f of props.feedItems) expect(props.friendProfileHrefs[f.user_id]).toMatch(/^\/demo_friend_\d$/)
    expect(new Set(props.feedItems.map((f) => f.strava_activity_id))).toEqual(new Set([null]))
  })

  it('id 행이 없으면 같은 등급의 첫 액티비티 배지 한 행으로 바꾸고 Mystic은 고르지 않는다', () => {
    const without = { ...fixture, badges: fixture.badges.filter((b) => b.id !== FEED_BADGE_IDS.rare) }
    expect(pickFeedBadge(without, 'rare')?.id).toBe('x-rare-first')
    expect(pickFeedBadge({ ...fixture, badges: [badge('m', '미스틱', 'activity', 'mystic')] }, 'rare')).toBeNull()
  })

  it('행을 못 찾으면 다른 행의 값을 끌어오지 않고 그 행을 뺀다', () => {
    expect(buildFeedProps({ ...fixture, badges: [], pois: [], missions: [] }).feedItems).toEqual([])
    const noPoi = buildFeedProps({ ...fixture, pois: [] })
    expect(noPoi.feedItems.map((f) => f.event_type)).toEqual(['badge_earned', 'mission_completed', 'badge_earned'])
  })
})

describe('⑤ 트라이브 선택 화면', () => {
  it('트라이브는 sort_order 순이고 같은 값이면 내보낸 순서를 지키며 실제 화면이 읽는 열만 둔다', () => {
    const options = buildTribeOptions(fixture)
    expect(options.map((o) => o.name)).toEqual(['둘째', '첫째', '셋째', '넷째', '다섯째'])
    expect(Object.keys(options[0]).sort()).toEqual(['id', 'image_url', 'name', 'tagline'])
  })

  it('pick 0은 선택 없음, 1~5는 그 번째 트라이브가 선택된다', () => {
    expect(buildTribeProps(fixture, 0).selectedTribeId).toBeNull()
    expect([1, 2, 3, 4, 5].map((n) => buildTribeProps(fixture, n).selectedTribeId)).toEqual(['t-b', 't-a', 't-c', 't-d', 't-e'])
    expect(buildTribeProps(fixture, 6).selectedTribeId).toBeNull()
  })

  it('실제 TribeStep이 카드 5장을 그림 없이 그리고 선택은 aria-checked 한 장뿐이다', () => {
    const none = renderToStaticMarkup(createElement(CaptureTribeStep, buildTribeProps(fixture, 0)))
    const second = renderToStaticMarkup(createElement(CaptureTribeStep, buildTribeProps(fixture, 2)))
    expect(none.match(/role="radio"/g)).toHaveLength(5)
    expect(none).not.toContain('aria-checked="true"')
    expect(second.match(/aria-checked="true"/g)).toHaveLength(1)
    expect(second).toMatch(/aria-checked="true"[^>]*>.*첫째/)
    expect(second).not.toContain('<img')
    expect(second).toContain('첫째 소개')
  })

  it('온보딩 틀에는 하단 탭바가 없다', () => {
    const html = renderToStaticMarkup(createElement(TribeCapture, buildTribeProps(fixture, 1)))
    expect(html).not.toContain('jam-tabbar')
    expect(html).toContain('role="radiogroup"')
  })
})

describe('내보낸 실제 컨텐츠(content.json)와 문구', () => {
  it('ko.ts의 트라이브 이름 5개가 내보낸 활성 트라이브의 순서·철자와 같다', () => {
    expect(d.intro.philosophy.tribeNames).toHaveLength(5)
    if (introContent.tribes.length === 0) return
    expect(buildTribeOptions(introContent).map((t) => t.name)).toEqual([...d.intro.philosophy.tribeNames])
  })

  it('피드 행 4개가 모두 실제 행에서 오고 Mystic이 없다', () => {
    if (introContent.badges.length === 0) return
    const { feedItems } = buildFeedProps(introContent)
    expect(feedItems.map((f) => f.event_type)).toEqual(['badge_earned', 'mission_completed', 'badge_earned', 'item_picked_up'])
    for (const f of feedItems.filter((x) => x.event_type !== 'mission_completed')) {
      const row = introContent.badges.find((b) => b.id === (f.metadata as { badge_id: string }).badge_id)
      expect(row).toBeTruthy()
      expect(f.metadata).toMatchObject({ badge_name: row?.name, badge_image_url: row?.image_url, rarity: row?.rarity })
      expect(['rare', 'epic']).toContain(row?.rarity)
    }
    const mission = feedItems[1].metadata as { mission_id: string; mission_title: string }
    expect(introContent.missions.concat(introContent.missionDetails ?? []).find((m) => m.id === mission.mission_id)?.title).toBe(mission.mission_title)
    expect(JSON.stringify(feedItems)).not.toMatch(/mystic/i)
  })

  it('고정 용어: 새 문구에 «받다»·«줍다»가 없다', () => {
    const p = d.intro.philosophy
    expect([p.bigNew, p.bigNone, p.bigTogether, p.bigTribes, ...p.tribeNames].join(' ')).not.toMatch(/받|줍/)
  })
})

describe('철학 캡처 설정', () => {
  const config = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'scripts/intro-capture/targets.json'), 'utf8'))
  const target = (id: string) => config.targets.find((t: { id: string }) => t.id === id)

  it('새 캡처 id 8개가 알려져 있고 targets.json에 주소·요소 상자가 맞게 있다', () => {
    const ids = ['today-strava', 'feed-friends', ...[0, 1, 2, 3, 4, 5].map((n) => `tribe-pick-${n}`)]
    for (const id of ids) {
      expect(CAPTURE_IDS as readonly string[]).toContain(id)
      expect(target(id)).toBeTruthy()
    }
    expect(target('today-strava').screen).toBe('today?strava=none')
    expect(Object.keys(target('today-strava').boxes)).toEqual(['todayStatusLeft'])
    expect(target('feed-friends').screen).toBe('feed')
    expect(Object.keys(target('feed-friends').boxes)).toEqual(['feedList', 'feedRow1', 'feedRow3'])
    for (const n of [0, 1, 2, 3, 4, 5]) {
      expect(target(`tribe-pick-${n}`).screen).toBe(`tribe?pick=${n}`)
      expect(Object.keys(target(`tribe-pick-${n}`).boxes)).toEqual(['tribeList'])
    }
  })

  it('숨은 경로가 새 화면 값을 받는다', () => {
    const page = fs.readFileSync(path.join(process.cwd(), 'src/app/dev-sample/intro-capture/[screen]/page.tsx'), 'utf8')
    expect(page).toContain("strava === 'none'")
    expect(page).toContain("screen === 'feed'")
    expect(page).toContain("screen === 'tribe'")
  })

  it('캡처 틀이 온보딩 모양을 고를 수 있다', () => {
    const shell = fs.readFileSync(path.join(process.cwd(), 'src/lib/introCapture/CaptureShell.tsx'), 'utf8')
    expect(shell).toContain("frame?: 'main' | 'onboarding'")
    expect(shell).toContain('PAGE_GRADIENT_BACKGROUND')
  })
})

/**
 * 실제 캡처가 meta에 들어온 뒤에만 도는 점검이다(캡처 전에는 건너뛴다). 값이 어긋나면 글자를 12px 아래로 줄이지 않고 배율·판 구성을 고쳐야 한다.
 */
describe('실제 캡처 좌표가 판 창에 들어가는지(캡처 후)', () => {
  const cssToPanel = (panelWidth: number, zoom: number) => (panelWidth * zoom) / CAPTURE_VIEWPORT_WIDTH
  const SCALE = 3

  it('④ 행 목록(행 4개)이 중경 판 창 높이에 들어가거나 아래만 조금 잘린다', () => {
    const rect = targetRect('feed-friends', 'feedList', captureMeta)
    const entry = captureMeta.images['feed-friends']
    if (!rect || !entry) return
    const listPanelPx = (rect.h * entry.height) / SCALE * cssToPanel(MENU_PANEL_WIDTH, PHILOSOPHY_FEED_ZOOM)
    // 목록이 창보다 길면 아래만 잘린다(첫 행은 앵커가 위에서 온전히 보이게 한다). 잘림은 넷째 행의 등급 칩 줄 안쪽까지만 허용한다
    expect(listPanelPx).toBeLessThanOrEqual(MENU_MID_PANEL_HEIGHT + PHILOSOPHY_FEED_MAX_CLIP_PX)
    const overflow = listPanelPx - MENU_MID_PANEL_HEIGHT
    const shiftDown = (PHILOSOPHY_FEED_ANCHOR.y - 0.5) * MENU_MID_PANEL_HEIGHT
    // 위쪽 잘림 = 넘친 높이의 절반 − 아래로 민 만큼. 0 이하여야 첫 행 윗줄이 보인다
    expect(overflow / 2 - shiftDown).toBeLessThanOrEqual(0)
  })

  it('⑤ 카드 목록(카드 5장)이 판 창 높이에 들어간다', () => {
    const rect = targetRect('tribe-pick-0', 'tribeList', captureMeta)
    const entry = captureMeta.images['tribe-pick-0']
    if (!rect || !entry) return
    const listPanelPx = (rect.h * entry.height) / SCALE * (PHILOSOPHY_TRIBE_WIDTH / CAPTURE_VIEWPORT_WIDTH)
    expect(listPanelPx).toBeLessThanOrEqual(MENU_MID_PANEL_HEIGHT)
    for (let n = 1; n <= 5; n++) expect(captureMeta.images[`tribe-pick-${n}`]?.height).toBe(entry.height)
  })
})
