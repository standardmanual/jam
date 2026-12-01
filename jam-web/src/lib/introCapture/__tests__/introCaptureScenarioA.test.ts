/**
 * 시나리오 A 캡처 화면 props (티켓 20261201_1256)
 * 입력은 내보내기 조회 결과 모양의 고정 값이다(content.json이 없어도 통과한다).
 * 실행: cd jam-web && npx vitest run src/lib/introCapture/__tests__/introCaptureScenarioA.test.ts
 */
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { d } from '@/lib/i18n'
import type { IntroContent } from '../content'
import { buildRelayDropCandidates, buildRelayMissionProps, buildRelayNewsProps, buildRelayPickupDrop, buildRelayPoiCardProps, formatSerial } from '../buildProps'
import { SCENARIO_A_BADGE_ID, SCENARIO_A_BOOK_ID, SCENARIO_A_MISSION_ID, SCENARIO_A_POI_IDS, SCENARIO_A_SERIAL_PREFIX } from '../scenario'
import { notificationPlainText } from '@/lib/notifications/message'
import {
  EXPORT_QUERIES,
  SCENARIO_A_BADGE_ID as EXPORT_BADGE_ID,
  SCENARIO_A_MISSION_ID as EXPORT_MISSION_ID,
  SCENARIO_A_POI_IDS as EXPORT_POI_IDS,
} from '../../../../scripts/intro-capture/export-content.mjs'

const a = d.intro.scenarioA
const RARITIES = ['common', 'rare', 'epic', 'mystic'] as const
const badge = (rarity: string) =>
  ({ id: rarity === 'rare' ? SCENARIO_A_BADGE_ID : `other-${rarity}`, name: a.itemName, type: 'item', rarity, level: null, family_key: null, image_url: `/${rarity}/bus.png`, sort_order: 0, item_book_id: SCENARIO_A_BOOK_ID }) as IntroContent['badges'][number]

const fixture: IntroContent = {
  exportedAt: null,
  badges: RARITIES.map(badge),
  pois: [
    { id: SCENARIO_A_POI_IDS[0], name: a.places[0], latitude: 37.55, longitude: 126.99, category: 'mountain' },
    { id: SCENARIO_A_POI_IDS[1], name: a.places[1], latitude: 37.59, longitude: 126.97, category: 'mountain' },
  ],
  tribes: [],
  missions: [],
  todayCards: [],
  missionDetails: [
    {
      id: SCENARIO_A_MISSION_ID,
      title: a.missionTitle,
      description: '실제 설명',
      mission_type: 'engine_condition',
      condition_json: { sync_count: 1, drop_item_count: 1, pickup_item_count: 1 },
      condition_text: '동기화 1회, 드랍 1회, 픽업 1회',
      reward_points: 10,
      reward_badge_ids: [],
      status_display_type: 'achievement',
      image_url: '/cover.png',
      starts_at: '2026-01-01T00:00:00Z',
      ends_at: null,
    },
  ],
  metricLabels: [],
}

describe('미션 상세 props', () => {
  it('제목·설명·조건·보상·표지가 실제 행 그대로이고 배지 보상 행이 없다', () => {
    const p = buildRelayMissionProps(fixture)
    expect(p.mission.id).toBe(SCENARIO_A_MISSION_ID)
    expect(p.mission.title).toBe(a.missionTitle)
    expect(p.mission.description).toBe('실제 설명')
    expect(p.mission.condition_text).toBe('동기화 1회, 드랍 1회, 픽업 1회')
    expect(p.mission.reward_points).toBe(10)
    expect(p.mission.image_url).toBe('/cover.png')
    expect(p.mission.reward_badge_ids).toEqual([])
    expect(p.rewardBadges).toEqual([])
    expect(p.isParticipating).toBe(false)
  })

  it('조건 라벨 행이 없으면 불릿을 만들지 않고(null), 행이 없으면 제목만 시나리오 문구로 두고 던지지 않는다', () => {
    expect(buildRelayMissionProps(fixture).conditionBullets).toBeNull()
    const none = buildRelayMissionProps({ ...fixture, missionDetails: [] })
    expect(none.mission.title).toBe(a.missionTitle)
    expect(none.mission.image_url).toBeNull()
  })

  it('기간은 지금 진행 중이다(기준 시각에서 상대)', () => {
    const now = new Date('2026-12-01T00:00:00Z')
    const m = buildRelayMissionProps(fixture, now).mission
    expect(new Date(m.starts_at).getTime()).toBeLessThan(now.getTime())
    expect(new Date(m.ends_at as string).getTime()).toBeGreaterThan(now.getTime())
  })
})

describe('장소 카드·시트 props', () => {
  it('남산: 드랍된 종이 버스표는 RARE 행의 이름·그림 짝이고 «박민준»이 드랍했고 일련번호가 실제 시트 형식이다', () => {
    const card = buildRelayPoiCardProps(fixture, 0, 'dropped', SCENARIO_A_POI_IDS[0])
    expect(card.poi.id).toBe(SCENARIO_A_POI_IDS[0])
    expect(card.poi.name).toBe(a.places[0])
    expect(card.drops).toHaveLength(1)
    const [drop] = card.drops
    expect(drop.badge_id).toBe(SCENARIO_A_BADGE_ID)
    expect(drop.badge_name).toBe(a.itemName)
    expect(drop.badge_rarity).toBe('rare')
    expect(drop.badge_image_url).toBe('/rare/bus.png')
    expect(drop.dropper_name).toBe(a.people.dropper)
    expect(drop.serial).toBe(formatSerial(SCENARIO_A_SERIAL_PREFIX, a.serialNumber))
    expect(drop.serial).toMatch(/^[A-Z]{4}000042$/)
  })

  it('빈 카드는 드랍이 없고, 북악산은 다른 장소 행이다', () => {
    expect(buildRelayPoiCardProps(fixture, 0, 'empty', SCENARIO_A_POI_IDS[0]).drops).toEqual([])
    const bukak = buildRelayPoiCardProps(fixture, 1, 'dropped', SCENARIO_A_POI_IDS[1])
    expect(bukak.poi.id).toBe(SCENARIO_A_POI_IDS[1])
    expect(bukak.poi.name).toBe(a.places[1])
    expect(bukak.drops[0].dropper_name).not.toBe(a.people.dropper)
  })

  it('픽업 시트의 드랍은 카드의 드랍과 같다', () => {
    const card = buildRelayPoiCardProps(fixture, 0, 'dropped', SCENARIO_A_POI_IDS[0])
    expect(buildRelayPickupDrop(fixture, SCENARIO_A_POI_IDS[0]).serial).toBe(card.drops[0].serial)
  })

  it('드랍 시트의 개체는 같은 배지 한 행의 이름·그림·등급이고 일련번호 42가 있으며 Mystic이 아니다', () => {
    const sheet = buildRelayDropCandidates(fixture)
    expect(sheet.badgeName).toBe(a.itemName)
    expect(sheet.badgeImageUrl).toBe('/rare/bus.png')
    expect(sheet.rarity).toBe('rare')
    expect(sheet.candidates.map((c) => c.serial_number)).toContain(a.serialNumber)
    expect(new Set(sheet.candidates.map((c) => c.id)).size).toBe(sheet.candidates.length)
  })

  it('배지·장소 행이 없어도 던지지 않고 다른 그림을 끌어오지 않는다', () => {
    const empty: IntroContent = { ...fixture, badges: [], pois: [] }
    const drop = buildRelayPoiCardProps(empty, 0, 'dropped', SCENARIO_A_POI_IDS[0]).drops[0]
    expect(drop.badge_name).toBe(a.itemName)
    expect(drop.badge_image_url).toBeNull()
    expect(buildRelayDropCandidates(empty).badgeImageUrl).toBeNull()
  })
})

describe('소식 props', () => {
  it('맨 위 줄이 실제 문구 «정소윤님이 종이 버스표를 픽업했어요»이고 사진·실제 유저 정보가 없다', () => {
    const props = buildRelayNewsProps(fixture)
    expect(props.initialItems).toHaveLength(1)
    const [item] = props.initialItems
    expect(item.actor?.avatarUrl).toBeNull()
    expect(item.actor?.displayName).toBe(a.people.picker)
    expect(notificationPlainText(item)).toBe(`${a.people.picker}님이 ${a.itemName}를 픽업했어요`)
  })
})

describe('내보내기·캡처 설정', () => {
  const config = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'scripts/intro-capture/targets.json'), 'utf8'))
  it('내보내기가 읽는 id가 시나리오 값과 같고 SELECT 조회만 한다', () => {
    expect(EXPORT_MISSION_ID).toBe(SCENARIO_A_MISSION_ID)
    expect(EXPORT_BADGE_ID).toBe(SCENARIO_A_BADGE_ID)
    expect([...EXPORT_POI_IDS]).toEqual([...SCENARIO_A_POI_IDS])
    const keys = (EXPORT_QUERIES as Array<{ key: string; table: string }>).map((q) => q.key)
    expect(keys).toEqual(expect.arrayContaining(['scenarioAPois', 'scenarioABadge', 'missionDetails']))
    const source = fs.readFileSync(path.join(process.cwd(), 'scripts/intro-capture/export-content.mjs'), 'utf8')
    expect(source).not.toMatch(/\.(insert|update|upsert|delete)\(/)
  })

  it('시나리오 A 캡처 아홉 장이 targets.json에 있고 화면 주소가 숨은 경로의 relay 값과 맞는다', () => {
    const ids = config.targets.filter((t: { id: string }) => t.id.startsWith('relay-')).map((t: { id: string }) => t.id)
    expect(ids).toEqual([
      'relay-mission-default',
      'relay-mission-pressed',
      'relay-poi-namsan-empty',
      'relay-poi-namsan',
      'relay-pickup-sheet',
      'relay-poi-bukak-empty',
      'relay-drop-sheet',
      'relay-poi-bukak-mine',
      'relay-news',
    ])
    const screen = (id: string) => config.targets.find((t: { id: string }) => t.id === id).screen
    expect(screen('relay-pickup-sheet')).toBe('poi-sheet?v=relay-pickup')
    expect(screen('relay-drop-sheet')).toBe('poi-sheet?v=relay-drop')
    expect(screen('relay-news')).toBe('news?relay=1')
  })
})
