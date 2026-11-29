/**
 * 밸런스 서브 대시보드의 목표·최소 표본·이동 칸 (티켓 20261022_1136 1회 a)
 *
 * 지키는 것:
 * 1. 지표 5개가 운영 로직 19.2절 표의 순서로 있고, 칸 id가 지표 안에서 겹치지 않는다
 * 2. 최소 표본: 비율형(지표 2·5·6)은 20명, 나머지는 5명이고 등급 체감은 기대 건수 5건에서 나온 노출량이다
 * 3. 이동 칸의 구역 키가 밸런스 설정 화면의 구역 레지스트리(`BALANCE_SECTIONS`)에 실제로 있고, 칸 키가 그 구역의 칸 정의에 있다
 *    (이름이 어긋나면 «바로 조정» 링크가 빈 곳으로 간다. 구역이 레지스트리에서 빠져도 잡는다)
 * 4. 월 아이템 배지(지표 3)는 동기화와 챕터 보상 두 구역을 가리킨다 (월 개수가 두 길의 합이다)
 */
import { describe, it, expect, vi } from 'vitest'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), prefetch: vi.fn(), refresh: vi.fn() }),
}))
vi.mock('@/lib/supabase/server', () => ({ createServiceClient: () => ({}) }))

import { BALANCE_SECTIONS } from '@/lib/admin/balance/sections'
import * as targets from '../targets'
import {
  MIN_EXPECTED_COUNT,
  MIN_RATIO_SAMPLE_USERS,
  MIN_SAMPLE_USERS,
  METRIC_SPECS,
  MONTH_DAYS,
  partSpec,
  RARITY_KEYS,
  RARITY_MIN_EXPOSURE,
  targetRate,
} from '../targets'
import { BALANCE_METRIC_KEYS } from '../types'

describe('지표 정의', () => {
  it('지표 5개가 운영 로직 19.2절의 순서로 있다', () => {
    expect(BALANCE_METRIC_KEYS.map((key) => METRIC_SPECS[key].title)).toEqual([
      '챕터 도달 속도',
      '한 달에 받는 아이템 배지',
      '등급 체감',
      '컬렉션 완성 속도',
      '인벤토리가 거의 가득 찬 유저의 비율',
    ])
    for (const key of BALANCE_METRIC_KEYS) expect(METRIC_SPECS[key].key).toBe(key)
  })

  it('칸 id는 지표 안에서 겹치지 않고, 목표는 낮은 값이 높은 값을 넘지 않는다', () => {
    for (const key of BALANCE_METRIC_KEYS) {
      const ids = METRIC_SPECS[key].parts.map((p) => p.id)
      expect(new Set(ids).size).toBe(ids.length)
      for (const spec of METRIC_SPECS[key].parts) {
        if (spec.target) expect(spec.target.low).toBeLessThanOrEqual(spec.target.high)
      }
    }
  })

  it('챕터 도달 속도는 챕터 5와 10 두 칸이고 둘 다 과반 도달이 목표다', () => {
    expect(METRIC_SPECS.chapter_reach.parts.map((p) => p.id)).toEqual(['chapter:5', 'chapter:10'])
    for (const spec of METRIC_SPECS.chapter_reach.parts) expect(spec.target).toMatchObject({ low: 0.5, high: 1 })
  })

  it('지워진 «캡슐을 여는 속도» 지표 키는 없다', () => {
    expect(BALANCE_METRIC_KEYS).not.toContain('capsule_open')
    expect(Object.keys(METRIC_SPECS)).toEqual([...BALANCE_METRIC_KEYS])
  })

  it('없는 칸을 찾으면 던진다', () => {
    expect(() => partSpec('chapter_reach', 'chapter:11')).toThrow()
  })
})

describe('최소 표본', () => {
  it('비율을 내는 지표 2·5·6은 20명, 사람 수로 세는 지표 3은 5명이다', () => {
    for (const key of ['chapter_reach', 'collection_complete', 'inventory_full'] as const) {
      for (const spec of METRIC_SPECS[key].parts) {
        expect(spec.minSample).toBe(MIN_RATIO_SAMPLE_USERS)
        expect(spec.sampleUnit).toBe('user')
      }
    }
    for (const spec of METRIC_SPECS.monthly_items.parts) expect(spec.minSample).toBe(MIN_SAMPLE_USERS)
    expect(MIN_RATIO_SAMPLE_USERS).toBe(20)
    expect(MIN_SAMPLE_USERS).toBe(5)
  })

  it('등급 체감은 기대 건수 5건에 이르는 노출량이다: Rare 5유저-주, Epic 5유저-월, Mystic 18유저-월', () => {
    expect(RARITY_MIN_EXPOSURE).toEqual({ rare: 5, epic: 5, mystic: 18 })
    for (const rarity of RARITY_KEYS) {
      const exposure = RARITY_MIN_EXPOSURE[rarity]
      expect(partSpec('rarity_feel', rarity).minSample).toBe(exposure)
      // 최소 노출량이면 기대 건수가 5건 이상이고, 한 단위 적으면 5건에 모자란다
      expect(targetRate(rarity) * exposure).toBeGreaterThanOrEqual(MIN_EXPECTED_COUNT)
      expect(targetRate(rarity) * (exposure - 1)).toBeLessThan(MIN_EXPECTED_COUNT)
    }
    expect(partSpec('rarity_feel', 'rare').sampleUnit).toBe('user_week')
    expect(partSpec('rarity_feel', 'epic').sampleUnit).toBe('user_month')
    expect(partSpec('rarity_feel', 'mystic').sampleUnit).toBe('user_month')
  })
})

describe('이동 칸', () => {
  it('구역 키는 BALANCE_SECTIONS에 있고 칸 키는 그 구역의 칸 정의에 모두 있다', () => {
    for (const key of BALANCE_METRIC_KEYS) {
      const { adjust } = METRIC_SPECS[key]
      expect(adjust.length, `${key}의 이동 칸`).toBeGreaterThan(0)
      for (const { sectionId, fieldKeys } of adjust) {
        const section = BALANCE_SECTIONS.find((def) => def.binding.id === sectionId)
        expect(section, `${key}의 구역 ${sectionId}`).toBeDefined()
        const defined = new Set(section?.binding.fields.map((field) => field.key))
        expect(fieldKeys.length).toBeGreaterThan(0)
        for (const fieldKey of fieldKeys) expect(defined.has(fieldKey), `${key}의 칸 ${fieldKey}`).toBe(true)
      }
    }
  })

  it('한 지표 안에서 같은 구역을 두 번 가리키지 않는다', () => {
    for (const key of BALANCE_METRIC_KEYS) {
      const ids = METRIC_SPECS[key].adjust.map((target) => target.sectionId)
      expect(new Set(ids).size, key).toBe(ids.length)
    }
  })

  it('이동 구역: 월 아이템 배지는 동기화와 챕터 보상, 챕터 도달 속도는 챕터와 서비스 활동 JAM 두 구역이다', () => {
    const sections = Object.fromEntries(
      BALANCE_METRIC_KEYS.map((key) => [key, METRIC_SPECS[key].adjust.map((target) => target.sectionId)])
    )
    expect(sections).toEqual({
      chapter_reach: ['chapter', 'servicejam'],
      monthly_items: ['sync', 'chapter_reward'],
      rarity_feel: ['sync'],
      collection_complete: ['collection'],
      inventory_full: ['inventory'],
    })
    expect(METRIC_SPECS.monthly_items.adjust.map((target) => target.fieldKeys)).toEqual([
      ['sync_item_guaranteed'],
      [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `reward_count:${n}`),
    ])
    expect(METRIC_SPECS.collection_complete.adjust[0].fieldKeys).toEqual(['tier_up_probability'])
    expect(METRIC_SPECS.inventory_full.adjust[0].fieldKeys).toEqual(['max_slots'])
  })

  it('챕터 도달 속도는 챕터 구역의 필요 JAM required_jam:N(1~9)과 서비스 활동 JAM 구역의 칸을 가리킨다', () => {
    expect(METRIC_SPECS.chapter_reach.adjust[0]).toEqual({
      sectionId: 'chapter',
      fieldKeys: [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `required_jam:${n}`),
    })
    expect(METRIC_SPECS.chapter_reach.adjust[1].sectionId).toBe('servicejam')
    expect(METRIC_SPECS.chapter_reach.adjust[1].fieldKeys).toEqual([
      'rule:locked_unlock:amount',
      'rule:badge_earned:amount',
      'rule:combine_success:amount',
      'rule:mission_complete:amount',
      'rule:collection_complete:amount',
      'rule:drop:amount',
      'rule:pickup:amount',
      'service_jam_daily_cap',
      'service_jam_weekly_cap',
    ])
  })
})

describe('한 달의 길이', () => {
  it('한 달 30일 상수는 하나다: 유저-월(지표 4)과 지표 3의 최근 구간이 같은 값을 쓴다', () => {
    expect(MONTH_DAYS).toBe(30)
    expect(targets).not.toHaveProperty('MONTHLY_WINDOW_DAYS')
  })
})
