/**
 * lib/jam/settlement — 잼 계산과 정산 (티켓 20261017_1423, 운영 로직 4.2~4.5절)
 *
 * 고정하는 것:
 * - 계산: 걷기 30분 30, 러닝 30분 90, 자전거 30분 60, 전기자전거 30분 30. 분은 내림. 교통수단 구간을 뺀 시간(`movingTimeSec`)을 쓴다.
 * - 종목 불일치로 걷기가 된 활동은 가벼움, 전기자전거는 원본 종목으로 가린다.
 * - 배율은 정책 값을 따른다.
 * - 활동한 날(KST): UTC 15:00 전후 경계, 늦게 동기화해도 활동한 날로 넘긴다.
 * - 같은 활동을 두 번 정산해도 원장은 한 줄. 활동 하나가 실패해도 나머지는 정산, 던지지 않는다.
 * - 챕터 점수 «모은 잼»은 세지 않는다(티켓 20261028_1733 3회): 정산이 `chapter_add_score`를 부르지 않는다. 정산 순서는 오래된 활동부터이고,
 *   같은 활동을 두 번 보내도 원장은 한 줄이다.
 * - 새 진행값 적립과 승급(C2a, 티켓 20261127_1729): 정산에 성공한 활동마다 `activity_settlement:<활동 id>` 키로 `chapter_jam_apply`를 `p_promote: true`로 부른다. 양은 원장에 기록된 양이다.
 *   잼 0 활동·`jam_apply` 실패 활동은 부르지 않고, 적립이 실패해도 정산 결과와 원장은 그대로다.
 * - 이번 정산으로 새로 오른 챕터는 `reachedChapters`로 모은다(여러 활동에서 오른 챕터 합침, 중복 제거, 오른 순서). 중복 키(`duplicate`)·적립 실패·챕터 없음은 모으지 않는다.
 * - 챕터 없음으로 건너뛴 활동은 `chapterDeferred`로 오래된 순서대로 돌려준다(티켓 20261128_2318). 이용 정지로 건너뛴 활동은 담지 않는다.
 * 공용 DB는 호출하지 않는다 — 가짜 클라이언트만 쓴다.
 *
 * 실행: cd jam-web && npx vitest run src/lib/jam/__tests__/settlement.test.ts
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'

import { DEFAULT_JAM_POLICY, type JamPolicy } from '../policy'
const logMock = vi.hoisted(() => vi.fn())

// 점수 실패 기록(logEngineDecision)이 실제 service 클라이언트를 만들지 않게 막는다
vi.mock('@/lib/engine-log', () => ({ logEngineDecision: (...args: unknown[]) => logMock(...args) }))

import { computeJamAmount, jamEarnedOn, jamIntensityOf, settleActivities, type JamSettleTarget } from '../settlement'

const MIN = 60

describe('computeJamAmount — 강도 배율 × 움직인 분(내림)', () => {
  it('걷기 30분은 30, 러닝 30분은 90, 자전거 30분은 60, 전기자전거 30분은 30이다', () => {
    expect(computeJamAmount({ jamActivityType: 'walking', movingTimeSec: 30 * MIN }, DEFAULT_JAM_POLICY)).toBe(30)
    expect(computeJamAmount({ jamActivityType: 'running', movingTimeSec: 30 * MIN }, DEFAULT_JAM_POLICY)).toBe(90)
    expect(computeJamAmount({ jamActivityType: 'cycling', sportType: 'Ride', movingTimeSec: 30 * MIN }, DEFAULT_JAM_POLICY)).toBe(60)
    expect(
      computeJamAmount({ jamActivityType: 'cycling', sportType: 'EBikeRide', movingTimeSec: 30 * MIN }, DEFAULT_JAM_POLICY)
    ).toBe(30)
  })

  it('등산은 보통(×2), 트레일러닝은 격함(×3)이다', () => {
    expect(computeJamAmount({ jamActivityType: 'hiking', movingTimeSec: 30 * MIN }, DEFAULT_JAM_POLICY)).toBe(60)
    expect(computeJamAmount({ jamActivityType: 'trail_running', movingTimeSec: 30 * MIN }, DEFAULT_JAM_POLICY)).toBe(90)
  })

  it('분은 내린다 (30분 59초는 30분)', () => {
    expect(computeJamAmount({ jamActivityType: 'running', movingTimeSec: 30 * MIN + 59 }, DEFAULT_JAM_POLICY)).toBe(90)
    expect(computeJamAmount({ jamActivityType: 'walking', movingTimeSec: 59 }, DEFAULT_JAM_POLICY)).toBe(0)
  })

  it('교통수단 구간을 뺀 시간이 쓰인다 (호출부가 구간을 뺀 움직인 시간을 넘긴다)', () => {
    // 러닝 40분 중 10분이 교통수단 구간이면 넘어오는 시간은 30분이다
    expect(computeJamAmount({ jamActivityType: 'running', movingTimeSec: (40 - 10) * MIN }, DEFAULT_JAM_POLICY)).toBe(90)
  })

  it('전기 산악자전거도 가벼움이다. sportType이 없으면 type으로 가린다', () => {
    expect(
      computeJamAmount({ jamActivityType: 'cycling', sportType: 'EMountainBikeRide', movingTimeSec: 30 * MIN }, DEFAULT_JAM_POLICY)
    ).toBe(30)
    expect(
      computeJamAmount({ jamActivityType: 'cycling', sportType: null, type: 'EBikeRide', movingTimeSec: 30 * MIN }, DEFAULT_JAM_POLICY)
    ).toBe(30)
    expect(
      computeJamAmount({ jamActivityType: 'cycling', sportType: null, type: 'Ride', movingTimeSec: 30 * MIN }, DEFAULT_JAM_POLICY)
    ).toBe(60)
  })

  it('종목 불일치로 걷기가 된 활동은 가벼움이다 (원래 러닝·자전거·전기자전거여도 ×1)', () => {
    // 정산 입력의 jamActivityType은 불일치 판정 뒤의 값('walking')이다
    expect(jamIntensityOf({ jamActivityType: 'walking', sportType: 'Run' })).toBe('light')
    expect(computeJamAmount({ jamActivityType: 'walking', sportType: 'Ride', movingTimeSec: 30 * MIN }, DEFAULT_JAM_POLICY)).toBe(30)
    expect(computeJamAmount({ jamActivityType: 'walking', sportType: 'EBikeRide', movingTimeSec: 30 * MIN }, DEFAULT_JAM_POLICY)).toBe(30)
  })

  it('정산 대상 종목이 아니거나 시간 값이 비정상이면 0이다', () => {
    expect(computeJamAmount({ jamActivityType: null, movingTimeSec: 30 * MIN }, DEFAULT_JAM_POLICY)).toBe(0)
    expect(computeJamAmount({ jamActivityType: 'swimming', movingTimeSec: 30 * MIN }, DEFAULT_JAM_POLICY)).toBe(0)
    expect(computeJamAmount({ jamActivityType: 'running', movingTimeSec: Number.NaN }, DEFAULT_JAM_POLICY)).toBe(0)
    expect(computeJamAmount({ jamActivityType: 'running', movingTimeSec: -60 }, DEFAULT_JAM_POLICY)).toBe(0)
  })

  it('강도 배율을 정책으로 바꾸면 계산에 반영된다', () => {
    const policy: JamPolicy = { ...DEFAULT_JAM_POLICY, intensity_light: 2, intensity_normal: 3, intensity_hard: 5 }
    expect(computeJamAmount({ jamActivityType: 'walking', movingTimeSec: 30 * MIN }, policy)).toBe(60)
    expect(computeJamAmount({ jamActivityType: 'hiking', movingTimeSec: 30 * MIN }, policy)).toBe(90)
    expect(computeJamAmount({ jamActivityType: 'running', movingTimeSec: 30 * MIN }, policy)).toBe(150)
  })
})

describe('jamEarnedOn — 활동한 날(KST)', () => {
  const NOW = new Date('2026-10-17T03:00:00Z')

  it('UTC 14:59:59 시작은 그날(KST 23:59:59), 15:00:00 시작은 다음 날(KST 00:00:00)이다', () => {
    expect(jamEarnedOn('2026-09-12T14:59:59Z', NOW)).toBe('2026-09-12')
    expect(jamEarnedOn('2026-09-12T15:00:00Z', NOW)).toBe('2026-09-13')
    expect(jamEarnedOn('2026-09-12T00:00:00Z', NOW)).toBe('2026-09-12')
  })

  it('늦게 동기화해도 동기화한 날이 아니라 활동한 날이다', () => {
    expect(jamEarnedOn('2026-09-01T01:00:00Z', NOW)).toBe('2026-09-01')
  })

  it('읽을 수 없는 시각은 null, 미래 날짜는 오늘(KST)로 맞춘다', () => {
    expect(jamEarnedOn('', NOW)).toBeNull()
    expect(jamEarnedOn('not-a-date', NOW)).toBeNull()
    expect(jamEarnedOn('2026-10-20T00:00:00Z', NOW)).toBe('2026-10-17')
  })
})

// ---------------------------------------------------------------------------------------------
// 정산 함수 — 가짜 클라이언트(원장 줄을 활동 id별로 하나만 받는다)

interface Ledger {
  /** source_activity_id → 원장에 기록된 줄 */
  lines: Map<string, { amount: number; earnedOn: string }>
  balance: number
  /** `jam_apply` 호출 인자 */
  rpcCalls: Record<string, unknown>[]
  /** `chapter_jam_apply`(새 진행값 적립) 호출 인자 */
  chapterCalls: Record<string, unknown>[]
  /** 적립된 멱등 키(같은 키는 한 번만 센다) */
  chapterKeys: Set<string>
  /** `jam_apply`·`chapter_jam_apply`가 아닌 RPC 이름(챕터 점수가 다시 불리지 않는지 본다) */
  otherRpcNames: string[]
  /** `jam_apply`가 불린 순서 */
  order: string[]
}

function makeLedgerClient(opts: {
  activityIds: Record<number, string>
  failFor?: Set<string>
  activitiesError?: boolean
  /** `chapter_jam_apply`가 RPC 오류를 돌려준다 */
  chapterFails?: boolean
  /** `chapter_jam_apply`가 키를 기록하지 않고 이 사유로 거절한다(챕터 없음·이용 정지, 마이그레이션 365) */
  chapterRejects?: 'no_chapter' | 'user_suspended'
  /** 활동 id → 그 활동을 처음 적립할 때 응답에 실을 오른 챕터 */
  reachedByActivity?: Record<string, number[]>
}): { supabase: SupabaseClient; ledger: Ledger } {
  const ledger: Ledger = { lines: new Map(), balance: 0, rpcCalls: [], chapterCalls: [], chapterKeys: new Set(), otherRpcNames: [], order: [] }
  const supabase = {
    from: (table: string) => {
      expect(table).toBe('strava_activities')
      const chain = {
        eq: () => chain,
        in: async (_col: string, ids: number[]) =>
          opts.activitiesError
            ? { data: null, error: { message: 'boom' } }
            : {
                data: ids.filter((id) => opts.activityIds[id]).map((id) => ({ id: opts.activityIds[id], strava_id: id })),
                error: null,
              },
      }
      return { select: () => chain }
    },
    rpc: async (name: string, args: Record<string, unknown>) => {
      if (name === 'chapter_jam_apply') {
        ledger.chapterCalls.push(args)
        if (opts.chapterFails) return { data: null, error: { message: 'chapter rpc failed' } }
        if (opts.chapterRejects) return { data: { ok: false, error: opts.chapterRejects }, error: null }
        const key = args.p_event_key as string
        if (ledger.chapterKeys.has(key)) return { data: { ok: true, duplicate: true, applied: 0 }, error: null }
        ledger.chapterKeys.add(key)
        const activityId = key.replace('activity_settlement:', '')
        return { data: { ok: true, duplicate: false, applied: args.p_amount, reachedChapters: opts.reachedByActivity?.[activityId] ?? [] }, error: null }
      }
      if (name !== 'jam_apply') {
        ledger.otherRpcNames.push(name)
        return { data: null, error: { message: 'unexpected rpc' } }
      }
      ledger.rpcCalls.push(args)
      ledger.order.push(`jam:${args.p_source_activity_id as string}`)
      const activityId = args.p_source_activity_id as string
      if (opts.failFor?.has(activityId)) return { data: null, error: { message: 'rpc failed' } }
      const existing = ledger.lines.get(activityId)
      if (existing) return { data: { amount: existing.amount, source_activity_id: activityId }, error: null }
      ledger.lines.set(activityId, { amount: args.p_amount as number, earnedOn: args.p_earned_on as string })
      ledger.balance += args.p_amount as number
      return { data: { amount: args.p_amount, source_activity_id: activityId }, error: null }
    },
  } as unknown as SupabaseClient
  return { supabase, ledger }
}

function target(stravaId: number, overrides: Partial<JamSettleTarget> = {}): JamSettleTarget {
  return {
    stravaId,
    startDate: '2026-09-12T00:00:00Z',
    movingTimeSec: 30 * MIN,
    jamActivityType: 'running',
    sportType: 'Run',
    type: 'Run',
    ...overrides,
  }
}

const NOW = new Date('2026-10-17T03:00:00Z')

beforeEach(() => {
  logMock.mockReset()
  logMock.mockResolvedValue(undefined)
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('settleActivities', () => {
  it('활동마다 jam_apply(activity_settlement, 활동 id, 활동한 날 KST)를 부르고 합계를 돌려준다', async () => {
    const { supabase, ledger } = makeLedgerClient({ activityIds: { 1: 'act-1', 2: 'act-2' } })
    const result = await settleActivities(
      supabase,
      'user-1',
      [target(1), target(2, { jamActivityType: 'walking', sportType: 'Walk', type: 'Walk' })],
      DEFAULT_JAM_POLICY,
      NOW
    )

    expect(result.total).toBe(90 + 30)
    expect(result.items).toEqual([
      { stravaId: 1, activityId: 'act-1', amount: 90, earnedOn: '2026-09-12' },
      { stravaId: 2, activityId: 'act-2', amount: 30, earnedOn: '2026-09-12' },
    ])
    expect(ledger.rpcCalls[0]).toEqual({
      p_user_id: 'user-1',
      p_amount: 90,
      p_reason: 'activity_settlement',
      p_source_activity_id: 'act-1',
      p_earned_on: '2026-09-12',
    })
  })

  it('p_earned_on은 활동한 날이다 — 늦게 동기화해도, UTC 15:00 경계에서도', async () => {
    const { supabase, ledger } = makeLedgerClient({ activityIds: { 1: 'act-1', 2: 'act-2', 3: 'act-3' } })
    await settleActivities(
      supabase,
      'user-1',
      [
        target(1, { startDate: '2026-09-12T14:59:59Z' }),
        target(2, { startDate: '2026-09-12T15:00:00Z' }),
        target(3, { startDate: '2026-08-01T01:00:00Z' }), // 두 달 가까이 늦게 동기화한 활동
      ],
      DEFAULT_JAM_POLICY,
      NOW
    )
    const dateOf = (id: string) => ledger.lines.get(id)?.earnedOn
    expect(dateOf('act-1')).toBe('2026-09-12')
    expect(dateOf('act-2')).toBe('2026-09-13')
    expect(dateOf('act-3')).toBe('2026-08-01')
    // 어느 줄도 동기화한 날(2026-10-17)로 잡히지 않는다
    expect([...ledger.lines.values()].map((l) => l.earnedOn)).not.toContain('2026-10-17')
  })

  it('같은 활동을 두 번 정산해도 원장은 한 줄이고 가진 양은 한 번만 늘어난다', async () => {
    const { supabase, ledger } = makeLedgerClient({ activityIds: { 1: 'act-1' } })
    await settleActivities(supabase, 'user-1', [target(1)], DEFAULT_JAM_POLICY, NOW)
    const second = await settleActivities(supabase, 'user-1', [target(1)], DEFAULT_JAM_POLICY, NOW)

    expect(ledger.lines.size).toBe(1)
    expect(ledger.balance).toBe(90)
    // 두 번째는 기존 줄을 돌려받으므로 원장에 기록된 양 그대로다
    expect(second.total).toBe(90)
  })

  it('JAM이 0인 활동(1분 미만, 배율 0)은 원장을 부르지 않는다', async () => {
    const { supabase, ledger } = makeLedgerClient({ activityIds: { 1: 'act-1', 2: 'act-2' } })
    const result = await settleActivities(
      supabase,
      'user-1',
      [target(1, { movingTimeSec: 59 }), target(2, { jamActivityType: 'walking' })],
      { ...DEFAULT_JAM_POLICY, intensity_light: 0 },
      NOW
    )
    expect(ledger.rpcCalls).toEqual([])
    expect(result).toEqual({ total: 0, items: [], reachedChapters: [], chapterDeferred: [] })
  })

  it('활동 하나의 정산이 실패해도 나머지는 정산하고 던지지 않는다', async () => {
    const { supabase, ledger } = makeLedgerClient({ activityIds: { 1: 'act-1', 2: 'act-2' }, failFor: new Set(['act-1']) })
    const result = await settleActivities(supabase, 'user-1', [target(1), target(2)], DEFAULT_JAM_POLICY, NOW)

    expect(result.items.map((i) => i.stravaId)).toEqual([2])
    expect(result.total).toBe(90)
    expect(ledger.lines.has('act-1')).toBe(false)
  })

  it('활동 id를 읽지 못하면 정산을 건너뛰고 던지지 않는다', async () => {
    const { supabase, ledger } = makeLedgerClient({ activityIds: { 1: 'act-1' }, activitiesError: true })
    const result = await settleActivities(supabase, 'user-1', [target(1)], DEFAULT_JAM_POLICY, NOW)
    expect(result).toEqual({ total: 0, items: [], reachedChapters: [], chapterDeferred: [] })
    expect(ledger.rpcCalls).toEqual([])
  })

  it('저장된 활동 행이 없는 활동은 건너뛴다', async () => {
    const { supabase, ledger } = makeLedgerClient({ activityIds: { 1: 'act-1' } })
    const result = await settleActivities(supabase, 'user-1', [target(1), target(2)], DEFAULT_JAM_POLICY, NOW)
    expect(result.items.map((i) => i.stravaId)).toEqual([1])
    expect(ledger.rpcCalls).toHaveLength(1)
  })

  it('시작 시각을 읽을 수 없는 활동은 건너뛴다 (동기화한 날로 잡히지 않게)', async () => {
    const { supabase, ledger } = makeLedgerClient({ activityIds: { 1: 'act-1' } })
    const result = await settleActivities(supabase, 'user-1', [target(1, { startDate: '' })], DEFAULT_JAM_POLICY, NOW)
    expect(result.total).toBe(0)
    expect(ledger.rpcCalls).toEqual([])
  })

  it('클라이언트가 예외를 던져도 던지지 않는다', async () => {
    const supabase = {
      from: () => {
        throw new Error('network')
      },
    } as unknown as SupabaseClient
    await expect(settleActivities(supabase, 'user-1', [target(1)], DEFAULT_JAM_POLICY, NOW)).resolves.toEqual({
      total: 0,
      items: [],
      reachedChapters: [],
      chapterDeferred: [],
    })
  })

  it('대상이 없으면 아무것도 부르지 않는다', async () => {
    const supabase = {
      from: () => {
        throw new Error('호출되면 안 된다')
      },
    } as unknown as SupabaseClient
    await expect(settleActivities(supabase, 'user-1', [], DEFAULT_JAM_POLICY, NOW)).resolves.toEqual({ total: 0, items: [], reachedChapters: [], chapterDeferred: [] })
  })
})

describe('settleActivities — 챕터 점수 «모은 JAM»을 세지 않는다 (티켓 20261028_1733 3회)', () => {
  it('정산된 활동이 있어도 chapter_add_score를 부르지 않고 실패 기록도 남기지 않는다', async () => {
    const { supabase, ledger } = makeLedgerClient({ activityIds: { 1: 'act-1', 2: 'act-2' } })

    const result = await settleActivities(
      supabase,
      'user-1',
      [target(1), target(2, { jamActivityType: 'walking', sportType: 'Walk', type: 'Walk', startDate: '2026-09-12T15:00:00Z' })],
      DEFAULT_JAM_POLICY,
      NOW
    )

    expect(result.total).toBe(120)
    expect(ledger.rpcCalls).toHaveLength(2)
    expect(ledger.otherRpcNames).toEqual([])
    expect(logMock).not.toHaveBeenCalled()
  })

  it('오래된 활동부터 정산한다(원장 순서)', async () => {
    const { supabase, ledger } = makeLedgerClient({ activityIds: { 1: 'act-new', 2: 'act-old' } })

    await settleActivities(
      supabase,
      'user-1',
      // 입력은 최근 활동이 앞에 있다
      [target(1, { startDate: '2026-09-14T00:00:00Z' }), target(2, { startDate: '2026-09-10T00:00:00Z' })],
      DEFAULT_JAM_POLICY,
      NOW
    )

    expect(ledger.order).toEqual(['jam:act-old', 'jam:act-new'])
  })

  it('같은 활동을 두 번 정산해도 원장은 한 줄이다', async () => {
    const { supabase, ledger } = makeLedgerClient({ activityIds: { 1: 'act-1' } })

    await settleActivities(supabase, 'user-1', [target(1)], DEFAULT_JAM_POLICY, NOW)
    await settleActivities(supabase, 'user-1', [target(1)], DEFAULT_JAM_POLICY, NOW)

    expect(ledger.lines.size).toBe(1)
  })
})

describe('settleActivities — 새 진행값 적립과 승급 (C2a, 티켓 20261127_1729)', () => {
  it('정산 성공 뒤 활동마다 activity_settlement:<활동 id> 키로 승급 모드(p_promote true)로 원장에 기록된 양만큼 적립한다', async () => {
    const { supabase, ledger } = makeLedgerClient({ activityIds: { 1: 'act-1', 2: 'act-2' } })

    await settleActivities(
      supabase,
      'user-1',
      [target(1), target(2, { jamActivityType: 'walking', sportType: 'Walk', type: 'Walk', startDate: '2026-09-13T00:00:00Z' })],
      DEFAULT_JAM_POLICY,
      NOW
    )

    expect(ledger.chapterCalls).toEqual([
      { p_user_id: 'user-1', p_amount: 90, p_event_key: 'activity_settlement:act-1', p_promote: true },
      { p_user_id: 'user-1', p_amount: 30, p_event_key: 'activity_settlement:act-2', p_promote: true },
    ])
    expect(ledger.otherRpcNames).toEqual([])
    expect(logMock).not.toHaveBeenCalled()
  })

  it('같은 활동을 다시 정산해도 정산 결과는 그대로이고 같은 키로 다시 부른다 (DB가 중복을 거른다)', async () => {
    const { supabase, ledger } = makeLedgerClient({ activityIds: { 1: 'act-1' } })

    const first = await settleActivities(supabase, 'user-1', [target(1)], DEFAULT_JAM_POLICY, NOW)
    const second = await settleActivities(supabase, 'user-1', [target(1)], DEFAULT_JAM_POLICY, NOW)

    expect(second).toEqual(first)
    expect(ledger.chapterCalls).toHaveLength(2)
    expect(ledger.chapterCalls[1]).toEqual(ledger.chapterCalls[0])
    expect(ledger.chapterKeys.size).toBe(1)
    // 중복은 정상이라 기록이 없다
    expect(logMock).not.toHaveBeenCalled()
  })

  it('적립 호출이 실패(RPC 오류)해도 정산 결과와 원장 줄은 그대로이고 chapter_jam_apply_failed를 남긴다', async () => {
    const { supabase, ledger } = makeLedgerClient({ activityIds: { 1: 'act-1', 2: 'act-2' }, chapterFails: true })

    const result = await settleActivities(supabase, 'user-1', [target(1), target(2)], DEFAULT_JAM_POLICY, NOW)

    expect(result.total).toBe(180)
    expect(result.items.map((i) => i.activityId)).toEqual(['act-1', 'act-2'])
    expect(ledger.lines.size).toBe(2)
    expect(ledger.balance).toBe(180)
    expect(logMock).toHaveBeenCalledWith(
      'points',
      'chapter_jam_apply_failed',
      'user-1',
      expect.objectContaining({ eventKey: 'activity_settlement:act-1', amount: 90 })
    )
  })

  it('여러 활동에서 오른 챕터를 오른 순서대로 합치고 중복은 한 번만 담는다', async () => {
    const { supabase } = makeLedgerClient({
      activityIds: { 1: 'act-1', 2: 'act-2', 3: 'act-3' },
      reachedByActivity: { 'act-1': [2], 'act-2': [2, 3], 'act-3': [] },
    })

    const result = await settleActivities(
      supabase,
      'user-1',
      [target(1), target(2, { startDate: '2026-09-13T00:00:00Z' }), target(3, { startDate: '2026-09-14T00:00:00Z' })],
      DEFAULT_JAM_POLICY,
      NOW
    )

    expect(result.reachedChapters).toEqual([2, 3])
  })

  it('같은 활동을 두 번 정산하면 승급은 한 번만 반영된다 — 두 번째는 duplicate라 오른 챕터를 모으지 않는다', async () => {
    const { supabase, ledger } = makeLedgerClient({ activityIds: { 1: 'act-1' }, reachedByActivity: { 'act-1': [4] } })

    const first = await settleActivities(supabase, 'user-1', [target(1)], DEFAULT_JAM_POLICY, NOW)
    const second = await settleActivities(supabase, 'user-1', [target(1)], DEFAULT_JAM_POLICY, NOW)

    expect(first.reachedChapters).toEqual([4])
    expect(second.reachedChapters).toEqual([])
    expect(second.total).toBe(first.total)
    expect(ledger.chapterKeys.size).toBe(1)
  })

  it('적립이 실패하면 오른 챕터는 비어 있고 정산 결과(합계·항목)는 그대로다', async () => {
    const { supabase } = makeLedgerClient({ activityIds: { 1: 'act-1' }, chapterFails: true, reachedByActivity: { 'act-1': [2] } })

    const result = await settleActivities(supabase, 'user-1', [target(1)], DEFAULT_JAM_POLICY, NOW)

    expect(result.reachedChapters).toEqual([])
    expect(result.total).toBe(90)
    expect(result.items).toHaveLength(1)
  })

  it('정산 대상이 없으면 오른 챕터도 비어 있다', async () => {
    const { supabase } = makeLedgerClient({ activityIds: {} })

    await expect(settleActivities(supabase, 'user-1', [], DEFAULT_JAM_POLICY, NOW)).resolves.toEqual({ total: 0, items: [], reachedChapters: [], chapterDeferred: [] })
  })

  it('JAM이 0인 활동과 jam_apply가 실패한 활동은 적립을 부르지 않는다', async () => {
    const { supabase, ledger } = makeLedgerClient({ activityIds: { 1: 'act-1', 2: 'act-2', 3: 'act-3' }, failFor: new Set(['act-2']) })

    await settleActivities(supabase, 'user-1', [target(1, { movingTimeSec: 59 }), target(2), target(3, { startDate: '2026-09-13T00:00:00Z' })], DEFAULT_JAM_POLICY, NOW)

    expect(ledger.chapterCalls.map((c) => c.p_event_key)).toEqual(['activity_settlement:act-3'])
  })
})

describe('settleActivities — 챕터가 없어 건너뛴 활동은 chapterDeferred로 돌려준다 (티켓 20261128_2318)', () => {
  it('챕터 없음이면 원장은 기록하고 건너뛴 활동을 오래된 순서로 chapterDeferred에 담는다', async () => {
    const { supabase, ledger } = makeLedgerClient({ activityIds: { 1: 'act-1', 2: 'act-2' }, chapterRejects: 'no_chapter' })
    const newer = target(2, { startDate: '2026-09-13T00:00:00Z' })
    const older = target(1, { startDate: '2026-09-12T00:00:00Z' })

    const result = await settleActivities(supabase, 'user-1', [newer, older], DEFAULT_JAM_POLICY, NOW)

    expect(ledger.lines.size).toBe(2)
    expect(result.total).toBe(180)
    expect(result.reachedChapters).toEqual([])
    expect(result.chapterDeferred).toEqual([
      { stravaId: 1, activityId: 'act-1', amount: 90, earnedOn: '2026-09-12' },
      { stravaId: 2, activityId: 'act-2', amount: 90, earnedOn: '2026-09-13' },
    ])
  })

  it('이용 정지로 건너뛴 활동은 담지 않는다', async () => {
    const { supabase } = makeLedgerClient({ activityIds: { 1: 'act-1' }, chapterRejects: 'user_suspended' })

    const result = await settleActivities(supabase, 'user-1', [target(1)], DEFAULT_JAM_POLICY, NOW)

    expect(result.total).toBe(90)
    expect(result.chapterDeferred).toEqual([])
  })

  it('챕터가 있어 적립됐거나 적립이 실패한 활동은 담지 않는다', async () => {
    const ok = makeLedgerClient({ activityIds: { 1: 'act-1' } })
    const failed = makeLedgerClient({ activityIds: { 1: 'act-1' }, chapterFails: true })

    expect((await settleActivities(ok.supabase, 'user-1', [target(1)], DEFAULT_JAM_POLICY, NOW)).chapterDeferred).toEqual([])
    expect((await settleActivities(failed.supabase, 'user-1', [target(1)], DEFAULT_JAM_POLICY, NOW)).chapterDeferred).toEqual([])
  })
})
