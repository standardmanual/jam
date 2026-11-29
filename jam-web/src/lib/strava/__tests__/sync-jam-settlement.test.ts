/**
 * strava/sync — 잼 정산과 대량 수령 경보 (티켓 20261017_1423, 운영 로직 4.2~4.5절·16.3절)
 *
 * 고정하는 것:
 * - 인정 필터와 어뷰징 필터를 모두 통과한 활동만 `jam_apply`로 정산한다(걸러진 활동은 정산하지 않는다).
 *   첫 동기화는 최근 1건이다.
 * - `p_earned_on`은 활동한 날의 KST 날짜다 — UTC 15:00 전후 경계, 늦게 동기화한 활동이 동기화한 날로 잡히지 않는다.
 * - 같은 활동을 두 번 처리해도 원장은 한 줄이다.
 * - 종목 불일치로 걷기가 된 활동은 가벼움(×1), 전기자전거는 가벼움, 자전거는 보통(×2).
 * - 정산 실패는 동기화를 막지 않는다. 경보 기준선은 정산 전에 읽고, 경보 발송 실패는 결과를 바꾸지 않는다.
 * - 동기화 응답에 `jamEarned`가 실리고 기존 필드는 그대로다.
 * - 승급 연결(C2a, 티켓 20261127_1729): 정산이 `chapter_jam_apply`를 승급 모드로 부르고, 새로 오른 챕터가 있을 때만 `processChapterRise`를 `skipBadgeEvaluation: true`로 부른다.
 *   같은 동기화를 두 번 해도 DB가 같은 키를 거르므로 오름 처리는 한 번이다. 끝 판정은 `JAM_SYNC_TRIGGERS`뿐이고(캡슐 열기 지표 없음), 정산 없는 경로는 `JAM_EMPTY_SYNC_TRIGGERS`뿐이다.
 * - 챕터 없는 유저(티켓 20261128_2318): 정산이 챕터 없음으로 건너뛴 활동을 `chapterDeferred`로 돌려주고(이용 정지는 제외), 동기화가 챕터 1을 새로 시작한 직후 같은 키로 더해
 *   오른 챕터를 오름 처리한다(시작이 이미 처리한 챕터 제외). 이미 챕터가 있는 유저·이용 정지 유저는 변동 없고, 같은 동기화를 다시 해도 이중으로 더하지 않는다.
 *
 * 실제 Strava·공용 DB·슬랙은 호출하지 않는다 — 가짜 클라이언트와 발송 함수 모킹만 쓴다.
 *
 * 실행: cd jam-web && npx vitest run src/lib/strava/__tests__/sync-jam-settlement.test.ts
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { StravaSummaryActivity } from '@/types/strava'

const { createServiceClientMock, getAllActivitiesMock, postOpsSlackMock, riseMock } = vi.hoisted(() => ({
  riseMock: vi.fn<(...args: unknown[]) => Promise<void>>(async () => {}),
  createServiceClientMock: vi.fn(),
  getAllActivitiesMock: vi.fn(),
  postOpsSlackMock: vi.fn(),
}))

vi.mock('@/lib/supabase/server', () => ({ createServiceClient: createServiceClientMock }))
vi.mock('@/lib/chapter/rise', () => ({ processChapterRise: (...args: unknown[]) => riseMock(...args) }))
// 캡슐 받기 막힘(티켓 20261105_0101)은 sync-capsule-receive-block.test.ts가 맡는다 — 이 파일은 막히지 않은 유저로 본다.
vi.mock('@/lib/capsule/receive-block', async () => {
  const actual = await vi.importActual<typeof import('@/lib/capsule/receive-block')>('@/lib/capsule/receive-block')
  return { ...actual, readCapsuleReceiveBlocked: async () => ({ blocked: false, free: 50, needed: 2 }) }
})
vi.mock('@/lib/utils', () => ({
  decrypt: vi.fn(async (v: string) => v),
  encrypt: vi.fn(async (v: string) => v),
}))
vi.mock('@/lib/strava/api', async () => {
  const actual = await vi.importActual<typeof import('@/lib/strava/api')>('@/lib/strava/api')
  return {
    ...actual,
    getAllActivities: getAllActivitiesMock,
    getActivityStreams: vi.fn(async () => ({ route: [[37.5, 127.0]], velocitySmooth: [], time: [] })),
    refreshStravaToken: vi.fn(),
  }
})
vi.mock('@/lib/admin/opsInbox/slack', async () => {
  const actual = await vi.importActual<typeof import('@/lib/admin/opsInbox/slack')>('@/lib/admin/opsInbox/slack')
  return { ...actual, postOpsSlack: postOpsSlackMock }
})
vi.mock('@/lib/drop-engine/syncIssueRun', () => ({ issueSyncItemBadges: vi.fn(async () => ({ issuedBadgeIds: [], pendingCount: 0 })) }))
vi.mock('@/lib/badge-engine/index', () => ({ evaluateBadges: vi.fn(async () => []) }))
vi.mock('@/lib/badge-engine/jamActionBadges', () => ({ evaluateJamActionBadges: vi.fn(async () => []) }))
vi.mock('@/lib/badge-engine/usageBadges', () => ({
  recordDailySyncAndEvaluate: vi.fn(async () => []),
  evaluateCheckinUsageBadges: vi.fn(async () => []),
}))
vi.mock('@/lib/itembook/checker', () => ({
  checkItemBookCompletion: vi.fn(async () => ({ completedIds: [], rewardBadgesIssued: 0, rewardBadgeIds: [] })),
}))
vi.mock('@/lib/itembook/completable', () => ({ findCompletableItemBooks: vi.fn(async () => []) }))
vi.mock('@/lib/missions/checker', () => ({
  checkMissions: vi.fn(async () => ({ completedMissionIds: [], awardedBadgeIds: [] })),
}))
vi.mock('@/lib/activity-feed', () => ({ recordFeedEvent: vi.fn(async () => {}) }))
vi.mock('@/lib/notifications', () => ({
  createNotification: vi.fn(async () => {}),
  dailyGroupKey: vi.fn(() => 'group-key'),
}))
vi.mock('@/lib/notifications/recap', () => ({ recordActivityRecap: vi.fn(async () => {}) }))
vi.mock('@/lib/notifications/batch/collections', () => ({ selectCompletableDrafts: vi.fn(() => []) }))
vi.mock('@/lib/engine-log', () => ({ logEngineDecision: vi.fn(async () => {}) }))
vi.mock('@/lib/poi/matcher', () => ({ matchPoisForActivity: vi.fn(async () => []) }))

// 트라이브 게이트(티켓 20261021_1247)는 sync-tribe-gate.test.ts가 맡는다 — 이 파일은 트라이브를 고른 유저로 본다.
vi.mock('@/lib/tribe/gate', () => ({ assertHasTribe: async () => {} }))

import { processFetchedActivities, syncStravaActivities } from '../sync'
import { evaluateJamActionBadges } from '@/lib/badge-engine/jamActionBadges'
import { JAM_EMPTY_SYNC_TRIGGERS, JAM_SYNC_TRIGGERS } from '@/lib/badge-engine/jamActionProgressTriggers'

const USER_ID = 'user-jam'
const FUTURE = '2099-01-01T00:00:00.000Z'

/** 가짜 DB 상태 — 활동 저장·원장 줄·일별 모은 양을 담는다 */
interface World {
  upsertedRows: Record<string, unknown>[]
  /** strava_id → 저장된 활동 행 id */
  activityIds: Map<number, string>
  /** source_activity_id → 원장 줄 */
  ledger: Map<string, { amount: number; earnedOn: string }>
  balance: number
  /** jam_daily_earned 행. 정산이 늘리면 여기에 더해진다(기준선을 정산 뒤에 읽으면 값이 달라진다) */
  dailyRows: { earned_on: string; amount: number }[]
  rpcCalls: Record<string, unknown>[]
  /** 호출 순서: 'baseline'(jam_daily_earned 조회) · 'upsert'(활동 저장) · 'rpc'(jam_apply) */
  events: string[]
  rpcError: boolean
  /** `chapter_jam_apply` 호출 인자 */
  chapterCalls: Record<string, unknown>[]
  /** 적립된 멱등 키(같은 키는 한 번만 센다) */
  chapterKeys: Set<string>
  /** 활동 id → 그 활동을 처음 적립할 때 응답에 실을 오른 챕터 */
  chapterReached: Record<string, number[]>
  /** 챕터가 없는 유저다. `chapter_start`가 챕터 1을 만들면 false가 된다 (티켓 20261128_2318) */
  noChapter: boolean
  /** 이용 정지 중이다 — `chapter_jam_apply`가 `user_suspended`로 거절한다 */
  suspended: boolean
  /** `chapter_start` 호출 수 */
  chapterStartCalls: number
  /** `chapter_start`가 돌려줄 오른 챕터(챕터 1 포함) */
  chapterStartReached: number[]
}

function makeWorld(overrides: Partial<World> = {}): World {
  return {
    upsertedRows: [],
    activityIds: new Map(),
    ledger: new Map(),
    balance: 0,
    dailyRows: [],
    rpcCalls: [],
    events: [],
    rpcError: false,
    chapterCalls: [],
    chapterKeys: new Set(),
    chapterReached: {},
    noChapter: false,
    suspended: false,
    chapterStartCalls: 0,
    chapterStartReached: [1],
    ...overrides,
  }
}

function makeFakeSupabase(world: World, opts: { initialSyncDone?: boolean } = {}): SupabaseClient {
  const from = (table: string) => {
    if (table === 'strava_connections') {
      return {
        select: () => ({
          eq: () => ({
            single: async () => ({
              data: {
                id: 'conn-1',
                user_id: USER_ID,
                strava_athlete_id: 1,
                access_token: 'enc',
                refresh_token: 'enc',
                token_expires_at: FUTURE,
                last_synced_at: null,
                backfill_completed: true,
                first_sync_pending: false,
                disconnected_at: null,
                disconnect_reason: null,
              },
              error: null,
            }),
          }),
        }),
        update: () => {
          const chain: Record<string, unknown> = {
            eq: () => chain,
            is: () => chain,
            select: async () => ({ data: [{ user_id: USER_ID }], error: null }),
            then: (onFulfilled: (v: { error: null }) => unknown) => Promise.resolve({ error: null }).then(onFulfilled),
          }
          return chain
        },
      }
    }
    if (table === 'user_chapters') {
      return {
        select: () => ({
          eq: () => ({ maybeSingle: async () => ({ data: { chapter_no: world.noChapter ? null : 1 }, error: null }) }),
        }),
      }
    }
    if (table === 'users') {
      return {
        select: () => ({
          eq: () => ({ maybeSingle: async () => ({ data: { initial_sync_done: opts.initialSyncDone ?? true }, error: null }) }),
        }),
      }
    }

    let selectedCols = ''
    const builder: Record<string, unknown> = {
      select: (cols?: string, selectOpts?: { count?: string; head?: boolean }) => {
        selectedCols = cols ?? ''
        if (table === 'user_checkin_badge_earns' && selectOpts?.head) {
          const chain = {
            eq: () => chain,
            then: (onFulfilled: (v: { count: number; error: null }) => unknown) =>
              Promise.resolve({ count: 0, error: null }).then(onFulfilled),
          }
          return chain
        }
        return builder
      },
      eq: () => builder,
      in: () => builder,
      gte: () => builder,
      lte: () => builder,
      is: () => builder,
      not: () => builder,
      order: () => builder,
      limit: () => builder,
      upsert: async (rows: Record<string, unknown>[]) => {
        if (table === 'strava_activities') {
          world.events.push('upsert')
          for (const row of rows) {
            world.upsertedRows.push(row)
            const stravaId = row.strava_id as number
            if (!world.activityIds.has(stravaId)) world.activityIds.set(stravaId, `act-${stravaId}`)
          }
        }
        return { error: null }
      },
      single: async () => ({ data: null, error: null }),
      maybeSingle: async () => ({ data: null, error: null }),
      insert: async () => ({ error: null }),
      then(onFulfilled: (v: { data: unknown; error: unknown }) => unknown, onRejected?: (e: unknown) => unknown) {
        if (table === 'jam_daily_earned') {
          world.events.push('baseline')
          return Promise.resolve({ data: world.dailyRows, error: null }).then(onFulfilled, onRejected)
        }
        if (table === 'strava_activities' && selectedCols === 'id, strava_id') {
          const data = [...world.activityIds.entries()].map(([strava_id, id]) => ({ id, strava_id }))
          return Promise.resolve({ data, error: null }).then(onFulfilled, onRejected)
        }
        return Promise.resolve({ data: [], error: null }).then(onFulfilled, onRejected)
      },
    }
    return builder
  }

  const rpc = async (name: string, args: Record<string, unknown>) => {
    if (name === 'chapter_start') {
      world.chapterStartCalls += 1
      world.noChapter = false
      return { data: [{ score_added: 0, current_chapter: 1, reached_chapters: world.chapterStartReached }], error: null }
    }
    if (name === 'chapter_jam_apply') {
      world.chapterCalls.push(args)
      const key = args.p_event_key as string
      // 챕터가 없거나 이용 정지면 DB는 키를 기록하지 않고 거절한다(마이그레이션 365)
      if (world.suspended) return { data: { ok: false, error: 'user_suspended' }, error: null }
      if (world.noChapter) return { data: { ok: false, error: 'no_chapter' }, error: null }
      if (world.chapterKeys.has(key)) return { data: { ok: true, duplicate: true, applied: 0 }, error: null }
      world.chapterKeys.add(key)
      const reachedChapters = world.chapterReached[key.replace('activity_settlement:', '')] ?? []
      return { data: { ok: true, duplicate: false, applied: args.p_amount, chapterNo: 2, chapterJam: 0, reachedChapters }, error: null }
    }
    if (name !== 'jam_apply') return { data: null, error: { message: `알 수 없는 rpc ${name}` } }
    world.events.push('rpc')
    world.rpcCalls.push(args)
    if (world.rpcError) return { data: null, error: { message: 'rpc failed' } }
    const activityId = args.p_source_activity_id as string
    const existing = world.ledger.get(activityId)
    if (existing) return { data: { amount: existing.amount, source_activity_id: activityId }, error: null }
    const amount = args.p_amount as number
    world.ledger.set(activityId, { amount, earnedOn: args.p_earned_on as string })
    world.balance += amount
    world.dailyRows.push({ earned_on: args.p_earned_on as string, amount })
    return { data: { amount, source_activity_id: activityId }, error: null }
  }

  return { from, rpc } as unknown as SupabaseClient
}

/** 인정 기준을 모두 갖춘 러닝 30분(10km/h). 필요한 칸만 덮어써서 바꾼다. id가 클수록 최근이다 */
function makeRaw(id: number, overrides: Partial<StravaSummaryActivity> = {}): StravaSummaryActivity {
  return {
    id,
    resource_state: 2,
    name: `Run ${id}`,
    distance: 5000,
    moving_time: 1800,
    elapsed_time: 1800,
    total_elevation_gain: 20,
    type: 'Run',
    sport_type: 'Run',
    start_date: `2026-09-${String(10 + id).padStart(2, '0')}T00:00:00Z`,
    start_date_local: `2026-09-${String(10 + id).padStart(2, '0')}T09:00:00`,
    timezone: '(GMT+09:00) Asia/Seoul',
    utc_offset: 32400,
    location_city: null,
    location_state: null,
    location_country: null,
    achievement_count: 0,
    kudos_count: 0,
    comment_count: 0,
    athlete_count: 1,
    photo_count: 0,
    map: { id: `m${id}`, summary_polyline: 'ENCODED', resource_state: 2 },
    trainer: false,
    commute: false,
    manual: false,
    private: false,
    visibility: 'everyone',
    flagged: false,
    gear_id: null,
    start_latlng: [37.5123, 127.0456],
    end_latlng: [],
    average_speed: 2.8,
    max_speed: 3.5,
    has_heartrate: false,
    heartrate_opt_out: false,
    display_hide_heartrate_option: false,
    upload_id: null,
    upload_id_str: null,
    external_id: null,
    pr_count: 0,
    total_photo_count: 0,
    has_kudoed: false,
    workout_type: null,
    suffer_score: null,
    ...overrides,
  } as unknown as StravaSummaryActivity
}

let world: World

beforeEach(() => {
  vi.clearAllMocks()
  world = makeWorld()
  postOpsSlackMock.mockResolvedValue({ ok: true })
  vi.spyOn(console, 'info').mockImplementation(() => {})
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

const run = (raws: StravaSummaryActivity[], isFirstSync = false) =>
  processFetchedActivities(makeFakeSupabase(world), USER_ID, 'token', raws, isFirstSync, 'sync')

describe('JAM 정산 — 대상과 계산', () => {
  it('인정 활동은 jam_apply(activity_settlement, 저장된 활동 id)로 정산되고 합계가 결과에 실린다', async () => {
    const result = await run([makeRaw(1)])

    expect(result.settledCount).toBe(1)
    expect(result.jamEarned).toBe(90) // 러닝 30분 × 3
    expect(world.rpcCalls).toEqual([
      {
        p_user_id: USER_ID,
        p_amount: 90,
        p_reason: 'activity_settlement',
        p_source_activity_id: 'act-1',
        p_earned_on: '2026-09-11',
      },
    ])
    // 활동별 잼 값은 정산 단계 결과로 남는다(아이템 배지 발급이 쓴다)
    expect(result.jamSettlements).toEqual([{ stravaId: 1, activityId: 'act-1', amount: 90, earnedOn: '2026-09-11' }])
  })

  it('활동을 저장한 뒤에 정산한다 (활동 id가 있어야 원장에 쓸 수 있다)', async () => {
    await run([makeRaw(1)])
    expect(world.events.indexOf('upsert')).toBeGreaterThanOrEqual(0)
    expect(world.events.indexOf('upsert')).toBeLessThan(world.events.indexOf('rpc'))
  })

  it('인정되지 않은 활동(수동 입력·10분 미만)과 차량 속도로 걸러진 활동은 정산하지 않는다', async () => {
    const result = await run([
      makeRaw(1, { manual: true }),
      makeRaw(2, { moving_time: 599 }),
      makeRaw(3, { average_speed: 100 / 3.6 }), // 100km/h > 기본 60km/h
      makeRaw(4),
    ])

    expect(result.settledCount).toBe(1)
    expect(world.rpcCalls.map((c) => c.p_source_activity_id)).toEqual(['act-4'])
    expect(result.jamEarned).toBe(90)
  })

  it('인정 활동이 하나도 없으면 정산도 기준선 조회도 하지 않고 jamEarned는 0이다', async () => {
    const result = await run([makeRaw(1, { manual: true })])
    expect(world.rpcCalls).toEqual([])
    expect(world.events).not.toContain('baseline')
    expect(result.jamEarned).toBe(0)
    expect(result.jamSettlements).toEqual([])
  })

  it('새 활동이 0건이면 jamEarned는 0이다', async () => {
    const result = await run([])
    expect(result.jamEarned).toBe(0)
    expect(world.rpcCalls).toEqual([])
  })

  it('첫 동기화는 인정 활동 가운데 가장 최근 1건만 정산한다', async () => {
    const result = await run([makeRaw(1), makeRaw(2), makeRaw(3)], true)

    expect(result.settledCount).toBe(1)
    expect(world.rpcCalls.map((c) => c.p_source_activity_id)).toEqual(['act-3'])
    expect(result.jamEarned).toBe(90)
  })

  it('종목 불일치로 걷기가 된 활동은 가벼움(×1)이다 — 러닝 30분이 평균 3.6km/h면 30', async () => {
    const result = await run([makeRaw(1, { average_speed: 1.0 })])
    expect(result.jamEarned).toBe(30)
  })

  it('전기자전거 30분은 30, 자전거 30분은 60이다', async () => {
    const ebike = await run([makeRaw(1, { type: 'EBikeRide', sport_type: 'EBikeRide', average_speed: 4 })])
    expect(ebike.jamEarned).toBe(30)

    world = makeWorld()
    const ride = await run([makeRaw(2, { type: 'Ride', sport_type: 'Ride', average_speed: 4 })])
    expect(ride.jamEarned).toBe(60)
  })

  it('걷기 30분은 30이다', async () => {
    const result = await run([makeRaw(1, { type: 'Walk', sport_type: 'Walk', average_speed: 1.4 })])
    expect(result.jamEarned).toBe(30)
  })
})

describe('JAM 정산 — 활동한 날(KST)과 한 활동 한 번', () => {
  it('UTC 14:59:59 시작은 그날, 15:00:00 시작은 다음 날로 jam_daily_earned에 간다', async () => {
    await run([
      makeRaw(1, { start_date: '2026-09-12T14:59:59Z' }),
      makeRaw(2, { start_date: '2026-09-12T15:00:00Z' }),
    ])
    const dateOf = (id: string) => world.ledger.get(id)?.earnedOn
    expect(dateOf('act-1')).toBe('2026-09-12')
    expect(dateOf('act-2')).toBe('2026-09-13')
  })

  it('한참 늦게 동기화한 활동도 동기화한 날이 아니라 활동한 날로 잡힌다', async () => {
    await run([makeRaw(1, { start_date: '2026-08-01T01:00:00Z' })])
    expect(world.rpcCalls).toHaveLength(1)
    expect(world.rpcCalls[0].p_earned_on).toBe('2026-08-01')
  })

  it('같은 활동을 두 번 처리해도 원장은 한 줄이고 가진 양은 한 번만 늘어난다', async () => {
    await run([makeRaw(1)])
    await run([makeRaw(1)])

    expect(world.ledger.size).toBe(1)
    expect(world.balance).toBe(90)
    expect(world.dailyRows).toHaveLength(1)
  })
})

describe('JAM 정산 — 승급과 오름 처리 연결 (C2a, 티켓 20261127_1729)', () => {
  it('정산이 chapter_jam_apply를 승급 모드로 부르고, 오른 챕터가 있으면 오름 처리를 skipBadgeEvaluation 켜고 한 번 부른다', async () => {
    world.chapterReached = { 'act-1': [2], 'act-2': [2, 3] }

    await run([makeRaw(1), makeRaw(2)])

    expect(world.chapterCalls.map((c) => [c.p_event_key, c.p_promote])).toEqual([
      ['activity_settlement:act-1', true],
      ['activity_settlement:act-2', true],
    ])
    expect(riseMock).toHaveBeenCalledTimes(1)
    expect(riseMock).toHaveBeenCalledWith({ userId: USER_ID, reachedChapters: [2, 3] }, { skipBadgeEvaluation: true })
  })

  it('챕터가 오르지 않으면 오름 처리를 부르지 않는다', async () => {
    await run([makeRaw(1)])

    expect(world.chapterCalls).toHaveLength(1)
    expect(riseMock).not.toHaveBeenCalled()
  })

  it('같은 동기화(같은 활동)를 두 번 해도 진행값·승급은 한 번만 반영되어 오름 처리도 한 번이다', async () => {
    world.chapterReached = { 'act-1': [2] }

    await run([makeRaw(1)])
    await run([makeRaw(1)])

    expect(world.chapterKeys.size).toBe(1)
    expect(riseMock).toHaveBeenCalledTimes(1)
  })

  it('끝 판정에는 JAM_SYNC_TRIGGERS만 넘기고 캡슐 열기 지표는 더하지 않는다', async () => {
    world.chapterReached = { 'act-1': [2] }

    await run([makeRaw(1)])

    expect(vi.mocked(evaluateJamActionBadges)).toHaveBeenCalledTimes(1)
    expect(vi.mocked(evaluateJamActionBadges).mock.calls[0][1]).toEqual(JAM_SYNC_TRIGGERS)
  })

  it('정산할 활동이 없는 동기화는 오름 처리 없이 JAM_EMPTY_SYNC_TRIGGERS만 판정한다', async () => {
    await run([])

    expect(riseMock).not.toHaveBeenCalled()
    expect(vi.mocked(evaluateJamActionBadges).mock.calls.map((c) => c[1])).toEqual([JAM_EMPTY_SYNC_TRIGGERS])
  })
})

describe('JAM 정산 — 실패가 동기화를 막지 않는다', () => {
  it('jam_apply가 실패해도 동기화는 끝나고(활동 저장·settledCount) jamEarned는 0이다', async () => {
    world.rpcError = true
    const result = await run([makeRaw(1)])

    expect(result.settledCount).toBe(1)
    expect(result.jamEarned).toBe(0)
    expect(world.upsertedRows).toHaveLength(1)
    expect(world.upsertedRows[0]).toMatchObject({ strava_id: 1, filter_reason: null })
    expect(postOpsSlackMock).not.toHaveBeenCalled()
  })
})

describe('대량 수령 경보', () => {
  /** 12시간 러닝 = 720분 × 3 = 2,160 */
  const longRun = (id: number) => makeRaw(id, { moving_time: 12 * 3600, elapsed_time: 12 * 3600 })

  it('지난 기록이 없으면 1,200을 넘을 때만 #jam-alert로 알린다', async () => {
    await run([makeRaw(1)]) // 90
    expect(postOpsSlackMock).not.toHaveBeenCalled()

    world = makeWorld()
    await run([longRun(2)]) // 2,160
    expect(postOpsSlackMock).toHaveBeenCalledTimes(1)
    const [channel, text] = postOpsSlackMock.mock.calls[0] as [string, string]
    expect(channel).toBe('alert')
    expect(text).toContain('2,160')
  })

  it('지난 4주 주간 평균의 3배를 넘을 때만 알린다 — 기준선은 이번 정산 전에 읽는다', async () => {
    // 지난 4주 합계 100 → 주간 평균 25, 3배 75. 이번 동기화 90은 넘는다.
    // 기준선을 정산 뒤에 읽으면 합계가 190(평균 47.5, 3배 142.5)이 되어 알리지 않는다.
    world.dailyRows.push({ earned_on: '2026-10-10', amount: 100 })
    await run([makeRaw(1)])

    expect(world.events.indexOf('baseline')).toBeGreaterThanOrEqual(0)
    expect(world.events.indexOf('baseline')).toBeLessThan(world.events.indexOf('rpc'))
    expect(postOpsSlackMock).toHaveBeenCalledTimes(1)
  })

  it('주간 평균의 3배를 넘지 않으면 알리지 않는다', async () => {
    // 지난 4주 합계 400 → 주간 평균 100, 3배 300. 90은 넘지 않는다.
    world.dailyRows.push({ earned_on: '2026-10-10', amount: 400 })
    await run([makeRaw(1)])
    expect(postOpsSlackMock).not.toHaveBeenCalled()
  })

  it('경보 발송이 실패하거나 예외를 던져도 동기화 결과는 그대로다', async () => {
    const baselineResult = await run([longRun(1)])
    expect(postOpsSlackMock).toHaveBeenCalledTimes(1)

    world = makeWorld()
    postOpsSlackMock.mockResolvedValueOnce({ ok: false, error: 'not_configured' })
    const failed = await run([longRun(1)])
    expect(failed).toEqual(baselineResult)

    world = makeWorld()
    postOpsSlackMock.mockRejectedValueOnce(new Error('network'))
    const thrown = await run([longRun(1)])
    expect(thrown).toEqual(baselineResult)
  })

  it('받은 JAM이 0이면 경보 판정도 하지 않는다', async () => {
    await run([makeRaw(1, { manual: true })])
    expect(postOpsSlackMock).not.toHaveBeenCalled()
  })
})

describe('챕터 없는 유저의 첫 동기화 JAM — 챕터 시작 뒤에 더한다 (티켓 20261128_2318)', () => {
  const sync = async (raws: StravaSummaryActivity[]) => {
    createServiceClientMock.mockReturnValue(makeFakeSupabase(world))
    getAllActivitiesMock.mockResolvedValue(raws)
    return syncStravaActivities(USER_ID)
  }

  it('정산은 챕터가 없어 건너뛴 활동을 chapterDeferred로 오래된 순서로 돌려준다', async () => {
    world.noChapter = true

    const result = await run([makeRaw(2), makeRaw(1)])

    expect(result.chapterDeferred.map((i) => i.activityId)).toEqual(['act-1', 'act-2'])
    expect(result.chapterDeferred[0]).toEqual({ stravaId: 1, activityId: 'act-1', amount: 90, earnedOn: '2026-09-11' })
    expect(world.chapterKeys.size).toBe(0)
  })

  it('이용 정지로 건너뛴 활동은 chapterDeferred에 담지 않는다', async () => {
    world.suspended = true

    const result = await run([makeRaw(1)])

    expect(result.chapterDeferred).toEqual([])
  })

  it('챕터가 없던 유저는 챕터 1이 시작된 직후 그 동기화의 JAM이 같은 키로 더해진다', async () => {
    world.noChapter = true

    const result = await sync([makeRaw(1), makeRaw(2)])

    expect(result.jamEarned).toBe(180)
    expect(world.chapterStartCalls).toBe(1)
    const accepted = world.chapterCalls.slice(2) // 앞 둘은 정산 때 건너뛴 호출
    expect(world.chapterCalls.map((c) => c.p_event_key)).toEqual([
      'activity_settlement:act-1',
      'activity_settlement:act-2',
      'activity_settlement:act-1',
      'activity_settlement:act-2',
    ])
    expect(accepted.every((c) => c.p_promote === true && c.p_amount === 90)).toBe(true)
    expect([...world.chapterKeys]).toEqual(['activity_settlement:act-1', 'activity_settlement:act-2'])
  })

  it('더한 JAM으로 오른 챕터는 오름 처리하되, 챕터 시작이 이미 처리한 챕터는 다시 처리하지 않는다', async () => {
    world.noChapter = true
    world.chapterStartReached = [1]
    world.chapterReached = { 'act-1': [2], 'act-2': [2, 3] }

    await sync([makeRaw(1), makeRaw(2)])

    expect(riseMock).toHaveBeenCalledTimes(2)
    expect(riseMock).toHaveBeenNthCalledWith(1, { userId: USER_ID, reachedChapters: [1] })
    expect(riseMock).toHaveBeenNthCalledWith(2, { userId: USER_ID, reachedChapters: [2, 3] })

    riseMock.mockClear()
    world.noChapter = true
    world.chapterStartReached = [1, 2]
    world.chapterKeys.clear()

    await sync([makeRaw(1), makeRaw(2)])

    expect(riseMock).toHaveBeenNthCalledWith(1, { userId: USER_ID, reachedChapters: [1, 2] })
    expect(riseMock).toHaveBeenNthCalledWith(2, { userId: USER_ID, reachedChapters: [3] })
  })

  it('같은 동기화를 다시 돌려도 이중으로 더하지 않는다 — 같은 키는 DB가 한 번만 센다', async () => {
    world.noChapter = true
    world.chapterReached = { 'act-1': [2] }

    await sync([makeRaw(1)])
    await sync([makeRaw(1)])

    expect(world.chapterKeys.size).toBe(1)
    expect(world.chapterStartCalls).toBe(1)
    expect(riseMock).toHaveBeenCalledTimes(2) // 챕터 시작 1회 + 챕터 2 오름 1회
  })

  it('이미 챕터가 있는 유저는 변동이 없다 — 챕터 시작도 다시 더하기도 하지 않는다', async () => {
    const result = await sync([makeRaw(1)])

    expect(result.jamEarned).toBe(90)
    expect(world.chapterStartCalls).toBe(0)
    expect(world.chapterCalls).toHaveLength(1)
  })

  it('이용 정지 중인 유저는 챕터 시작 뒤에도 더하지 않는다', async () => {
    world.noChapter = true
    world.suspended = true

    await sync([makeRaw(1)])

    expect(world.chapterCalls).toHaveLength(1)
    expect(world.chapterKeys.size).toBe(0)
  })
})

describe('syncStravaActivities — 응답의 jamEarned', () => {
  it('이번 동기화로 받은 JAM 합계가 실리고 기존 응답 필드는 그대로다', async () => {
    createServiceClientMock.mockReturnValue(makeFakeSupabase(world))
    getAllActivitiesMock.mockResolvedValue([makeRaw(1), makeRaw(2)])

    const result = await syncStravaActivities(USER_ID)

    expect(result).toEqual({
      synced: 2,
      badges: 0,
      itemBooksCompleted: 0,
      missionsCompleted: 0,
      earnedBadges: [],
      earnedBadgesMore: 0,
      isFirstBadgeEver: false,
      completedMissionIds: [],
      jamEarned: 180,
      pendingItems: 0,
    })
  })

  it('활동이 없으면 jamEarned는 0이다', async () => {
    createServiceClientMock.mockReturnValue(makeFakeSupabase(world))
    getAllActivitiesMock.mockResolvedValue([])

    const result = await syncStravaActivities(USER_ID)

    expect(result.synced).toBe(0)
    expect(result.jamEarned).toBe(0)
  })

  it('정산이 실패해도 응답은 나가고 jamEarned는 0이다', async () => {
    world.rpcError = true
    createServiceClientMock.mockReturnValue(makeFakeSupabase(world))
    getAllActivitiesMock.mockResolvedValue([makeRaw(1)])

    const result = await syncStravaActivities(USER_ID)

    expect(result.synced).toBe(1)
    expect(result.jamEarned).toBe(0)
  })
})
