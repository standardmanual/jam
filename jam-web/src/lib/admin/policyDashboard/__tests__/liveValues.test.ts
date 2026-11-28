import { describe, it, expect, vi, beforeEach } from 'vitest'

const state = vi.hoisted(() => ({ rewardFails: false, clientFails: false, jamFails: false }))

vi.mock('@/lib/jam/policy', () => ({
  getJamPolicy: async () => {
    if (state.jamFails) throw new Error('jam_policy 조회 실패')
    return { intensity_light: 1 }
  },
}))
vi.mock('@/lib/abusing/policy', () => ({ getAbusingPolicy: async () => ({ vehicle_speed_filter_kmh: 60 }) }))
vi.mock('@/lib/combine/policy', () => ({ getCombinePolicy: async () => ({ fail_reward_points: 10 }) }))
vi.mock('@/lib/inventory/policy', () => ({ getInventoryPolicy: async () => ({ max_slots: 50 }) }))
// 시스템 드랍 설정도 `rarity_*` 열을 가진다 — 챕터 오름 보상 설정과 키가 겹치는 경우를 본다
vi.mock('@/lib/ambient-drop/config', () => ({
  getAmbientDropConfig: async () => ({ schedule_hour_kst: 9, rarity_common: 1, rarity_rare: 0 }),
}))
vi.mock('@/lib/supabase/server', () => ({
  createServiceClient: () => {
    if (state.clientFails) throw new Error('클라이언트 생성 실패')
    return {}
  },
}))
vi.mock('@/lib/chapter/reward/policy', () => ({
  getChapterRewardPolicy: async () => {
    if (state.rewardFails) throw new Error('chapter_reward_policy 조회 실패')
    return {
      other_tribe_probability: 0.2,
      rarity_common: 30,
      rarity_rare: 40,
      rarity_epic: 22,
      rarity_mystic: 8,
      pity_epic_threshold: 15,
    }
  },
}))

const { loadPolicyLiveValues } = await import('../liveValues')

describe('정책 실시간 설정값 읽기 (티켓 20261127_1741 C10a)', () => {
  beforeEach(() => {
    state.rewardFails = false
    state.clientFails = false
    state.jamFails = false
  })

  it('챕터 오름 보상 설정의 칸을 싣는다', async () => {
    const values = await loadPolicyLiveValues()
    expect(values.pity_epic_threshold).toBe(15)
    expect(values.other_tribe_probability).toBe(0.2)
    expect(values.max_slots).toBe(50)
  })

  it('다른 묶음과 열 이름(rarity_*)이 겹치면 다른 묶음 값이 이긴다', async () => {
    const values = await loadPolicyLiveValues()
    expect(values.rarity_common).toBe(1)
    expect(values.rarity_rare).toBe(0)
    // 겹치지 않는 보상 칸은 그대로 남는다
    expect(values.rarity_epic).toBe(22)
  })

  it('보상 설정을 읽지 못해도 던지지 않고 그 묶음의 값만 빠진다', async () => {
    state.rewardFails = true
    const values = await loadPolicyLiveValues()
    expect(values.pity_epic_threshold).toBeUndefined()
    expect(values.max_slots).toBe(50)
  })

  it('클라이언트 생성이 던져도 그 묶음의 실패로만 다룬다', async () => {
    state.clientFails = true
    const values = await loadPolicyLiveValues()
    expect(values.pity_epic_threshold).toBeUndefined()
    expect(values.vehicle_speed_filter_kmh).toBe(60)
  })

  it('다른 묶음이 실패해도 보상 설정은 남는다', async () => {
    state.jamFails = true
    const values = await loadPolicyLiveValues()
    expect(values.intensity_light).toBeUndefined()
    expect(values.pity_epic_threshold).toBe(15)
  })
})
