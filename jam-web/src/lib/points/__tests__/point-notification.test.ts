/**
 * awardPoints() → ① 활동 결산의 포인트 꼬리 / #44(운영진 지급·차감) 생성 규칙
 * 티켓 20260824_019 (3차 — 게이트 리뷰 FAIL 1) → 20260827_014(결산 재편)
 *
 * 검증 대상은 PRD §3 ①이 정한 트리거다:
 *   「`badge_point_reward`(미션 경유 포함)·`mission_point_reward`·`combine_fail_reward`·
 *    `combine_recipe_reward`의 양수 적립」(TS `awardPoints()`를 지나는 경로)
 * 컬렉션 완성 포인트(`item_book_completion_point_reward`)는 장착 DB 함수가 SQL로 직접 지급해 이 경로를 지나지 않는다.
 * 그 결산은 장착 라우트가 합친다 — `src/app/api/itembooks/[id]/slot/__tests__/route.test.ts`(티켓 20261129_1939 2차).
 *
 * 20260827_014 — 독립 행 #5(points_earned)는 사라지고 **결산 문장 꼬리**로 흡수됐다.
 * 20261129_1939 — 미션 완료 소식(#22)이 보상을 말하지 않게 되어(R4) 미션 경유분과
 * 미션·믹스·컬렉션 완성 포인트도 결산에 합친다. 운영진 지급·차감은 #44 그대로다.
 */
import { vi, beforeEach } from 'vitest'

const rpcMock = vi.fn()
vi.mock('@/lib/supabase/server', () => ({
  createServiceClient: () => ({ rpc: rpcMock }),
}))

const createNotificationMock = vi.fn()
vi.mock('@/lib/notifications', () => ({
  createNotification: (input: unknown) => createNotificationMock(input),
  dailyGroupKey: (type: string) => `${type}:2026-08-24`,
}))
// recap.ts는 index를 거쳐 createNotification을 부른다 — 같은 mock으로 잡히도록 실물을 쓴다

import { awardPoints } from '../index'
import { kstDateString } from '@/lib/notifications/kst'

const USER = '00000000-0000-0000-0000-0000000000aa'
const BADGE = '00000000-0000-0000-0000-0000000000bb'
const MISSION = '00000000-0000-0000-0000-0000000000cc'

type NotifyInput = { type: string; groupKey?: string; sumKeys?: string[]; payload?: Record<string, unknown> }

function notifyCalls(): NotifyInput[] {
  return createNotificationMock.mock.calls.map((c) => c[0] as NotifyInput)
}

beforeEach(() => {
  rpcMock.mockReset()
  rpcMock.mockResolvedValue({ data: { id: 'tx-1' }, error: null })
  createNotificationMock.mockReset()
  createNotificationMock.mockResolvedValue(null)
})

const RECAP_KEY = () => `activity_recap:${kstDateString(new Date())}`

describe('포인트 적립 — 결산 꼬리로 합쳐진다', () => {
  it('미션 보상 배지의 포인트(sourceMissionId 있음)도 결산에 합쳐진다', async () => {
    await awardPoints(USER, 500, 'badge_point_reward', {
      sourceBadgeId: BADGE,
      sourceMissionId: MISSION,
    })

    const calls = notifyCalls()
    expect(calls).toHaveLength(1)
    expect(calls[0].type).toBe('activity_recap')
    expect(calls[0].payload).toEqual({ points: 500 })
  })

  it('미션을 거치지 않은 배지 포인트(동기화·드랍)는 결산 꼬리로 들어간다', async () => {
    await awardPoints(USER, 250, 'badge_point_reward', { sourceBadgeId: BADGE })

    const calls = notifyCalls()
    expect(calls).toHaveLength(1)
    expect(calls[0].type).toBe('activity_recap')
    // 하루 단위 묶음 + points·jam 합산 (KST 기준 키 — recap.ts는 실제 groupKey 빌더를 쓴다). 포인트 쪽 payload는 그대로 `{ points }`다
    expect(calls[0].groupKey).toBe(RECAP_KEY())
    expect(calls[0].sumKeys).toEqual(['points', 'jam'])
    expect(calls[0].payload).toEqual({ points: 250 })
  })

  it('원장에는 미션 귀속이 남는다 — award_points RPC에 p_source_mission_id를 넘긴다', async () => {
    await awardPoints(USER, 500, 'badge_point_reward', {
      sourceBadgeId: BADGE,
      sourceMissionId: MISSION,
    })

    const args = rpcMock.mock.calls[0][1] as Record<string, unknown>
    expect(args.p_reason).toBe('badge_point_reward')
    expect(args.p_source_badge_id).toBe(BADGE)
    expect(args.p_source_mission_id).toBe(MISSION)
  })

  it.each([
    ['mission_point_reward', 300, { sourceMissionId: MISSION }],
    ['combine_fail_reward', 100, {}],
    ['combine_recipe_reward', 200, {}],
  ] as const)('%s 적립은 결산 points로 합산된다', async (reason, amount, options) => {
    await awardPoints(USER, amount, reason, options)

    const calls = notifyCalls()
    expect(calls).toHaveLength(1)
    expect(calls[0].type).toBe('activity_recap')
    expect(calls[0].groupKey).toBe(RECAP_KEY())
    expect(calls[0].sumKeys).toContain('points')
    expect(calls[0].payload).toEqual({ points: amount })
  })

  it('item_book_completion_point_reward는 이 경로의 결산 대상이 아니다 — 장착 라우트가 합친다(DB 함수가 직접 지급해 awardPoints를 지나지 않음)', async () => {
    await awardPoints(USER, 400, 'item_book_completion_point_reward', {})
    expect(createNotificationMock).not.toHaveBeenCalled()
  })

  it('미션 1건의 두 지급(mission_point_reward + badge_point_reward)은 같은 하루 결산 키로 보낸다', async () => {
    await awardPoints(USER, 300, 'mission_point_reward', { sourceMissionId: MISSION })
    await awardPoints(USER, 500, 'badge_point_reward', { sourceBadgeId: BADGE, sourceMissionId: MISSION })

    const calls = notifyCalls()
    expect(calls).toHaveLength(2)
    // 같은 groupKey + sumKeys에 points → DB에서 800으로 더해진다
    expect(calls.map((c) => c.groupKey)).toEqual([RECAP_KEY(), RECAP_KEY()])
    expect(calls.every((c) => c.sumKeys?.includes('points'))).toBe(true)
    expect(calls.reduce((sum, c) => sum + (c.payload?.points as number), 0)).toBe(800)
  })

  it('0원 적립은 결산을 만들지 않는다', async () => {
    await awardPoints(USER, 0, 'mission_point_reward', { sourceMissionId: MISSION })
    expect(createNotificationMock).not.toHaveBeenCalled()
  })
})

describe('#44 운영진 지급·차감 — 묶지 않는다', () => {
  it('admin_grant는 group_key 없이 개별 행을 만든다', async () => {
    await awardPoints(USER, 1000, 'admin_grant', { adminReasonLabel: 'event_promotion' })

    const calls = notifyCalls()
    expect(calls).toHaveLength(1)
    expect(calls[0].type).toBe('admin_points_changed')
    expect(calls[0].groupKey).toBeUndefined()
    expect(calls[0].payload).toEqual({ amount: 1000, direction: 'grant', reason: 'event_promotion' })
  })

  it('admin_deduct는 절대값 + direction=deduct로 담는다', async () => {
    await awardPoints(USER, -300, 'admin_deduct', { adminReasonLabel: 'error_correction' })

    const calls = notifyCalls()
    expect(calls).toHaveLength(1)
    expect(calls[0].payload).toEqual({ amount: 300, direction: 'deduct', reason: 'error_correction' })
  })
})
