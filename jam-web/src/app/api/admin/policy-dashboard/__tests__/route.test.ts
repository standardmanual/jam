import { describe, it, expect, vi, beforeEach } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const authState = vi.hoisted(() => ({
  isAdmin: true,
}))

vi.mock('@/lib/admin/auth', () => ({
  getAdminUser: async () => (authState.isAdmin ? { id: 'admin-1', email: 'admin@jam.test' } : null),
}))

vi.mock('@/lib/abusing/policy', () => ({
  getAbusingPolicy: async () => ({ vehicle_speed_filter_kmh: 60 }),
}))

vi.mock('@/lib/jam/policy', () => ({
  getJamPolicy: async () => ({ intensity_light: 1, intensity_normal: 2, intensity_hard: 3 }),
}))

vi.mock('@/lib/combine/policy', () => ({
  getCombinePolicy: async () => ({ fail_reward_points: 10 }),
}))

vi.mock('@/lib/inventory/policy', () => ({
  DEFAULT_INVENTORY_POLICY: { max_slots: 30 },
  getInventoryPolicy: async () => ({ max_slots: 50 }),
}))

vi.mock('@/lib/ambient-drop/config', () => ({
  getAmbientDropConfig: async () => ({ schedule_hour_kst: 9, max_active_per_poi: 3 }),
}))

const rewardState = vi.hoisted(() => ({ fail: false }))

vi.mock('@/lib/supabase/server', () => ({
  createServiceClient: () => ({}),
}))

// 챕터 오름 보상 설정(`chapter_reward_policy`). 시스템 드랍 설정과 `rarity_*` 열 이름이 겹치는지 보려고 같은 키를 둔다.
vi.mock('@/lib/chapter/reward/policy', () => ({
  getChapterRewardPolicy: async () => {
    if (rewardState.fail) throw new Error('chapter_reward_policy 조회 실패')
    return { pity_epic_threshold: 15, other_tribe_probability: 0.2, rarity_common: 30 }
  },
}))

const routeModule = await import('../route')
const { GET } = routeModule

describe('/api/admin/policy-dashboard API 라우트 검증', () => {
  beforeEach(() => {
    authState.isAdmin = true
    rewardState.fail = false
    vi.clearAllMocks()
  })

  it('비인가 사용자의 GET 요청은 403 Forbidden을 반환한다', async () => {
    authState.isAdmin = false
    const res = await GET()
    expect(res.status).toBe(403)
  })

  it('관리자의 GET 요청은 200과 정책 목록 및 실시간 값을 반환한다', async () => {
    const res = await GET()
    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.policies.length).toBeGreaterThan(10)
    expect(data.liveValues.vehicle_speed_filter_kmh).toBe(60)
    expect(data.liveValues.max_slots).toBe(50)
  })

  it('챕터 오름 보상 설정을 실시간 값으로 싣는다 (옛 캡슐 정책을 읽지 않는다)', async () => {
    const res = await GET()
    const data = await res.json()
    expect(data.liveValues.pity_epic_threshold).toBe(15)
    expect(data.liveValues.other_tribe_probability).toBe(0.2)
  })

  it('보상 설정을 읽지 못해도 던지지 않고 그 묶음의 값만 빠진다', async () => {
    rewardState.fail = true
    const res = await GET()
    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.liveValues.pity_epic_threshold).toBeUndefined()
    expect(data.liveValues.max_slots).toBe(50)
  })
})

// 정책 값을 바꾸는 일은 설정 화면(밸런스 설정 등)만 한다. 대시보드에는 저장 경로가 없다(티켓 20261022_1717).
describe('정책 대시보드에는 값을 저장하는 경로가 없다', () => {
  it('저장 라우트 파일(field/route.ts)이 없다', () => {
    const fieldRoute = fileURLToPath(new URL('../field/route.ts', import.meta.url))
    expect(existsSync(fieldRoute)).toBe(false)
  })

  it('정책 대시보드 라우트는 읽기(GET)만 내보낸다', () => {
    const methods = Object.keys(routeModule).filter((name) =>
      ['POST', 'PUT', 'PATCH', 'DELETE'].includes(name),
    )
    expect(methods).toEqual([])
  })

  it('대시보드 화면 코드가 저장 경로를 부르지 않는다', () => {
    const clientPath = fileURLToPath(
      new URL('../../../../../components/admin/policyDashboard/PolicyDashboardClient.tsx', import.meta.url),
    )
    const source = readFileSync(clientPath, 'utf-8')
    expect(source).not.toContain('/api/admin/policy-dashboard/field')
    expect(source).not.toContain("method: 'PUT'")
  })
})
