import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { createElement } from 'react'
import { EXPORT_QUERIES, mergeById } from '../../../../scripts/intro-capture/export-content.mjs'
import { introContent, pickTextFreeImage } from '../content'
import { buildMissionProps, buildTodayProps } from '../buildProps'
import { buildScenarioFeedCard, buildScenarioMission, SCENARIO_BRAND_NAME } from '../scenario'
import { DEMO_DISPLAY_NAME } from '../demoUser'
import { isIntroCaptureOpen } from '../access'
import { blockCaptureSideEffects } from '../CaptureShell'
import TodayGreeting from '@/app/(main)/TodayGreeting'

const webRoot = path.join(__dirname, '..', '..', '..', '..')
const read = (rel: string) => fs.readFileSync(path.join(webRoot, rel), 'utf8')

describe('내보내기 스크립트는 읽기 전용이다', () => {
  const source = read('scripts/intro-capture/export-content.mjs')

  it('쓰기 메서드를 쓰지 않는다', () => {
    for (const method of ['.insert(', '.update(', '.upsert(', '.delete(', '.rpc(']) {
      expect(source).not.toContain(method)
    }
    expect(source).toContain('.select(')
  })

  it('시나리오 배지·장소는 상위 1000건 밖이어도 이름·컬렉션 id로 따로 가져오고 SELECT·is·eq·not·in만 쓴다', () => {
    const rows = EXPORT_QUERIES as { key: string; mergeInto?: string; columns: string; filters: unknown[][] }[]
    expect(rows.find((q) => q.key === 'badges')!.columns).toContain('item_book_id')
    expect(rows.find((q) => q.key === 'pois')!.columns).toContain('linked_badge_id')
    const merged = rows.filter((q) => q.mergeInto)
    expect(merged.map((q) => q.mergeInto).sort()).toEqual(['badges', 'badges', 'badges', 'pois', 'pois', 'pois'])
    for (const q of rows) for (const [op] of q.filters) expect(['is', 'eq', 'not', 'in']).toContain(op)
    const ids = rows.find((q) => q.key === 'scenarioItemBadges')!.filters.find((f) => f[1] === 'item_book_id')![2]
    expect(ids).toEqual(['7ecbc840-6167-03a3-95b7-acca945951b1', '91696f3a-beb7-66f3-03c0-9398596ad56e'])
    expect(mergeById([{ id: 'a' }], [{ id: 'a' }, { id: 'b' }])).toEqual([{ id: 'a' }, { id: 'b' }])
  })

  it('유저 테이블을 읽지 않고 개인 정보 열을 고르지 않는다', () => {
    const tables = EXPORT_QUERIES.map((q: { table: string }) => q.table)
    for (const forbidden of ['users', 'user_badges', 'user_inventory', 'user_mission_participations', 'strava_connections']) {
      expect(tables).not.toContain(forbidden)
    }
    const columns = EXPORT_QUERIES.map((q: { columns: string }) => q.columns).join(',')
    for (const forbidden of ['email', 'avatar_url', 'username', 'user_id', 'created_by']) {
      expect(columns).not.toContain(forbidden)
    }
  })
})

describe('데이터에 실제 유저 정보가 없다', () => {
  it('내보낸 JSON에 유저 쪽 열이 없다', () => {
    const text = JSON.stringify(introContent)
    for (const key of ['"email"', '"avatar_url"', '"username"', '"user_id"', '"created_by"']) {
      expect(text).not.toContain(key)
    }
  })

  it('데모 유저 값과 시나리오는 가공 값이고 브랜드 이름은 파트너 브랜드다', () => {
    expect(DEMO_DISPLAY_NAME).toBe('잼러너')
    const mission = buildScenarioMission(introContent)
    expect(mission.description).toContain(SCENARIO_BRAND_NAME)
  })
})

describe('화면 props 조립', () => {
  const now = new Date('2026-12-01T12:00:00+09:00')

  it('미션: 참가 전, 진행 0, 목표 4', () => {
    const props = buildMissionProps(introContent)
    expect(props.isParticipating).toBe(false)
    expect(props.isCompleted).toBe(false)
    expect(props.progressValue).toBe(0)
    expect(props.mission.title).toBe('푸드트럭 네 번 만나기')
    expect(props.mission.condition_json).toEqual({ count: 4 })
    expect(props.mission.mission_type).toBe('activity_count')
  })

  it('미션은 기준 시각에서 진행 중이다', () => {
    const mission = buildScenarioMission(introContent, now)
    expect(new Date(mission.starts_at) <= now).toBe(true)
    expect(new Date(mission.ends_at as string) > now).toBe(true)
  })

  it('미션 보상은 포인트만이다: 배지 보상 행(레드 면)이 없다', () => {
    const props = buildMissionProps(introContent)
    expect(props.rewardBadges).toEqual([])
    expect(props.lockedRewardRarities).toEqual([])
    expect(props.mission.reward_badge_ids).toEqual([])
    expect(props.mission.reward_points).toBeGreaterThan(0)
    const card = buildTodayProps(introContent).cards[0]
    expect(card.resolved_mission?.reward_badge_count).toBe(0)
    expect(card.resolved_badges).toEqual([])
  })

  it('표지는 글자 없는 컨텐츠 이미지이고 홈 피드 카드와 같다', () => {
    const image = pickTextFreeImage(introContent)
    expect(image).toContain('909a1d32-461b-4b7d-ba83-3cb9ab203cee')
    expect(buildMissionProps(introContent).mission.image_url).toBe(image)
    expect(buildTodayProps(introContent).cards[0].cover_image_url).toBe(image)
  })

  it('홈 피드 카드 문구는 고정 용어를 쓰고 지역 칩이 없다', () => {
    const card = buildTodayProps(introContent).cards[0]
    expect(card.description).toContain('획득')
    expect(card.description).not.toContain('받')
    expect(card.region_label).toBeNull()
  })

  it('투데이: 푸드트럭 홈 피드 카드가 한 장 들어 있다', () => {
    const props = buildTodayProps(introContent)
    expect(props.cards).toHaveLength(1)
    expect(props.cards[0].title).toBe('푸드트럭이 떴다! 이번 주는 광화문역')
    expect(buildScenarioFeedCard(buildScenarioMission(introContent)).resolved_href).toContain('/missions/')
    expect(props.chapter?.ok).toBe(true)
  })
})

describe('인사말 모양은 홈 서버 페이지와 같다', () => {
  it('캡처용 인사말이 홈 페이지와 같은 문구·클래스를 쓴다', () => {
    const html = renderToStaticMarkup(createElement(TodayGreeting, { displayName: '잼러너' }))
    expect(html).toContain('class="text-2xl font-bold"')
    expect(html).toContain('잼러너님')
    expect(html).toContain('오늘도 좋은 하루예요')
    const home = read('src/app/(main)/page.tsx')
    expect(home).toContain('<p className="text-2xl font-bold">')
    expect(home).toContain('<span className="block truncate">{t(d.todayStatus.greetingName, { name: displayName })}</span>')
    expect(home).toContain('<span className="block">{d.todayStatus.greetingBody}</span>')
  })
})

describe('동작 막기', () => {
  it('API fetch는 거절하고 그 밖의 요청은 통과하며 gtag·sendBeacon은 빈 함수다', async () => {
    const original = vi.fn().mockResolvedValue('ok')
    const target = { fetch: original as unknown as typeof fetch, gtag: undefined as unknown, navigator: { sendBeacon: undefined as unknown } }
    blockCaptureSideEffects(target)
    await expect(target.fetch('/api/missions/x/join', { method: 'POST' })).rejects.toThrow()
    await expect(target.fetch('http://localhost:3000/api/today/events')).rejects.toThrow()
    expect(original).not.toHaveBeenCalled()
    await expect(target.fetch('/missions/x')).resolves.toBe('ok')
    expect(typeof target.gtag).toBe('function')
    expect(typeof target.navigator.sendBeacon).toBe('function')
  })

  it('프로덕션 배포에서는 캡처 경로를 닫는다', () => {
    expect(isIntroCaptureOpen({ VERCEL_ENV: 'production' })).toBe(false)
    expect(isIntroCaptureOpen({ VERCEL_ENV: 'preview' })).toBe(true)
    expect(isIntroCaptureOpen({})).toBe(true)
  })
})
