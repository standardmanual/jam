/**
 * JAM 2.0 노출 태그 시험 — 챕터 구간·챕터 거의 참·인벤토리 여유 (티켓 20261026_2030 1회차, 20261127_1746)
 *
 * 1) 순수 함수 경계 2) computeUserExposureTags 통합(Supabase 모의) 3) 방출 태그 ↔ 어드민 선택지 양쪽 대조.
 * 실행: cd jam-web && npx vitest run src/lib/today/__tests__/exposure-tags-jam2.test.ts
 */
import { describe, it, expect, vi } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'

type Row = Record<string, unknown>

const fixtures = vi.hoisted(() => ({
  chapters: {} as Record<string, Row | undefined>,
  inventories: {} as Record<string, Row | undefined>,
  /** 조회 오류를 반환할 테이블 → 메시지 */
  errorTables: {} as Record<string, string>,
  fromCalls: {} as Record<string, number>,
}))

const TABLE_FIXTURE: Record<string, 'chapters' | 'inventories'> = {
  user_chapters: 'chapters',
  inventory: 'inventories',
}

/** 챕터 1~9 필요 잼(챕터 10은 NULL). 운영 정의 표(chapter_definitions)와 같은 값이다 */
const DEFINITIONS = [870, 1120, 1260, 1600, 1980, 2205, 2700, 3300, 3960, null].map((required_jam, i) => ({
  chapter_no: i + 1,
  required_jam,
}))

/** 새 표만 유저별 고정 행을 돌려주고, 나머지 표는 빈 결과를 돌려주는 최소 쿼리 빌더 */
function mockSupabase() {
  const from = (table: string) => {
    fixtures.fromCalls[table] = (fixtures.fromCalls[table] ?? 0) + 1
    const eq: Record<string, unknown> = {}
    const builder: Record<string, unknown> = {}
    const chain = () => builder
    builder.select = chain
    builder.eq = (col: string, val: unknown) => {
      eq[col] = val
      return builder
    }
    for (const m of ['in', 'is', 'gte', 'lte', 'order']) builder[m] = chain
    builder.limit = () => Promise.resolve({ data: [], error: null })
    builder.maybeSingle = () => {
      if (fixtures.errorTables[table]) {
        return Promise.resolve({ data: null, error: { message: fixtures.errorTables[table] } })
      }
      const key = TABLE_FIXTURE[table]
      const row = key ? fixtures[key][eq.user_id as string] : undefined
      return Promise.resolve({ data: row ?? null, error: null })
    }
    builder.then = (resolve: (v: unknown) => void) => {
      if (fixtures.errorTables[table]) {
        return Promise.resolve({ data: null, error: { message: fixtures.errorTables[table] } }).then(resolve)
      }
      return Promise.resolve({ data: table === 'chapter_definitions' ? DEFINITIONS : [], error: null }).then(resolve)
    }
    return builder
  }
  return { from } as unknown as SupabaseClient
}

vi.mock('@/lib/supabase/server', () => ({ createServiceClient: () => mockSupabase() }))
vi.mock('@/lib/inputs/weather', () => ({ getTodayWeather: async () => null }))
vi.mock('@/lib/inputs/holidays', () => ({ getTodaySpecialDays: async () => [] }))

import { chapterBandTag, chapterNearlyRiseTag, computeUserExposureTags, inventoryRoomTag } from '../exposure'
import { computeChapterProgress } from '@/lib/chapter/progress'
import { CHAPTER_NEARLY_RISE_RATIO, INVENTORY_LOW_FREE_SLOTS } from '../exposureThresholds'
import { isTribeTag } from '../exposureTribe'
import { TODAY_EXPOSURE_TAG_OPTIONS } from '@/lib/admin/today-sections'

const NEW_TAGS = [
  'chapter_1_3',
  'chapter_4_6',
  'chapter_7_9',
  'chapter_10',
  'chapter_nearly_rise',
  'inventory_full',
  'inventory_nearly_full',
]

/** 티켓 20261127_1746에서 없앤 옛 태그 4개 */
const REMOVED_TAGS = ['capsule_full', 'capsule_nearly_full', 'jam_plenty', 'jam_low']

describe('chapterBandTag — 챕터 구간 경계', () => {
  it.each([
    [1, 'chapter_1_3'],
    [3, 'chapter_1_3'],
    [4, 'chapter_4_6'],
    [6, 'chapter_4_6'],
    [7, 'chapter_7_9'],
    [9, 'chapter_7_9'],
    [10, 'chapter_10'],
  ])('챕터 %i → %s', (no, tag) => {
    expect(chapterBandTag(no)).toBe(tag)
  })

  it.each([[0], [11], [-1], [2.5], [null], [undefined]])('챕터 %s는 태그 없음', (no) => {
    expect(chapterBandTag(no as number | null | undefined)).toBeNull()
  })
})

describe('chapterNearlyRiseTag — 챕터 게이지 진행', () => {
  it('경계: 0.79는 없음, 0.8·0.99는 거의 참, 1 이상은 없음', () => {
    expect(CHAPTER_NEARLY_RISE_RATIO).toBe(0.8)
    expect(chapterNearlyRiseTag(0.79)).toBeNull()
    expect(chapterNearlyRiseTag(0.8)).toBe('chapter_nearly_rise')
    expect(chapterNearlyRiseTag(0.99)).toBe('chapter_nearly_rise')
    expect(chapterNearlyRiseTag(1)).toBeNull()
    expect(chapterNearlyRiseTag(1.2)).toBeNull()
    expect(chapterNearlyRiseTag(0)).toBeNull()
  })

  it('진행이 없거나(챕터 없음·마지막 챕터) 숫자가 아니면 태그 없음', () => {
    expect(chapterNearlyRiseTag(null)).toBeNull()
    expect(chapterNearlyRiseTag(undefined)).toBeNull()
    expect(chapterNearlyRiseTag(Number.NaN)).toBeNull()
  })

  it('챕터 진행 계산과 이어 보면: 80% 경계, 마지막 챕터, 필요 0 JAM 이하는 태그 없음', () => {
    const progressOf = (jam: number, no: number, defs: { chapterNo: number; requiredJam: number | null }[]) =>
      computeChapterProgress(jam, no, defs)?.progress
    const defs = [
      { chapterNo: 1, requiredJam: 870 },
      { chapterNo: 2, requiredJam: 1120 },
      { chapterNo: 3, requiredJam: null },
    ]
    expect(chapterNearlyRiseTag(progressOf(695, 1, defs))).toBeNull() // 695/870 = 0.798 → 0.79
    expect(chapterNearlyRiseTag(progressOf(696, 1, defs))).toBe('chapter_nearly_rise') // 0.8
    expect(chapterNearlyRiseTag(progressOf(869, 1, defs))).toBe('chapter_nearly_rise')
    expect(chapterNearlyRiseTag(progressOf(870, 1, defs))).toBeNull()
    expect(chapterNearlyRiseTag(progressOf(5000, 3, defs))).toBeNull() // 마지막 챕터
    const zeroRequired = [
      { chapterNo: 1, requiredJam: 0 },
      { chapterNo: 2, requiredJam: 5 },
    ]
    expect(chapterNearlyRiseTag(progressOf(0, 1, zeroRequired))).toBeNull()
  })
})

describe('inventoryRoomTag — 남은 칸', () => {
  it('남은 칸 0은 가득 참, 1~3은 거의 가득 참, 4는 없음', () => {
    expect(INVENTORY_LOW_FREE_SLOTS).toBe(3)
    expect(inventoryRoomTag({ max_slots: 20, used_slots: 20 })).toBe('inventory_full')
    expect(inventoryRoomTag({ max_slots: 20, used_slots: 19 })).toBe('inventory_nearly_full')
    expect(inventoryRoomTag({ max_slots: 20, used_slots: 17 })).toBe('inventory_nearly_full')
    expect(inventoryRoomTag({ max_slots: 20, used_slots: 16 })).toBeNull()
  })

  it('used가 max보다 크면 가득 참, 행이 없으면 태그 없음', () => {
    expect(inventoryRoomTag({ max_slots: 20, used_slots: 25 })).toBe('inventory_full')
    expect(inventoryRoomTag(null)).toBeNull()
  })
})

describe('computeUserExposureTags 통합 — JAM 2.0 태그', () => {
  const now = new Date('2026-10-27T03:00:00Z')
  const CHAPTER_TAGS = NEW_TAGS.slice(0, 4)
  const pick = (tags: string[]) => tags.filter((t) => NEW_TAGS.includes(t))

  function seed(user: string, rows: { chapter?: number; jam?: number; inv?: [number, number] }) {
    if (rows.chapter !== undefined) fixtures.chapters[user] = { chapter_no: rows.chapter, chapter_jam: rows.jam ?? 0 }
    if (rows.inv) fixtures.inventories[user] = { used_slots: rows.inv[0], max_slots: rows.inv[1] }
  }

  it('조건을 만족하는 유저에게만 각 태그가 붙고, 행이 없는 유저는 하나도 받지 않는다', async () => {
    seed('u-a', { chapter: 2, jam: 1000, inv: [20, 20] }) // 1000/1120 = 0.89
    seed('u-b', { chapter: 10, jam: 9999, inv: [18, 20] }) // 마지막 챕터
    seed('u-c', { chapter: 5, jam: 100, inv: [5, 20] })

    const [a, b, c, none] = await Promise.all(
      ['u-a', 'u-b', 'u-c', 'u-none'].map((u) => computeUserExposureTags(u, now))
    )

    expect(pick(a)).toEqual(['chapter_1_3', 'chapter_nearly_rise', 'inventory_full'])
    expect(pick(b)).toEqual(['chapter_10', 'inventory_nearly_full'])
    expect(pick(c)).toEqual(['chapter_4_6'])
    expect(pick(none)).toEqual([])
    // 기존 태그는 그대로 앞에 있다
    expect(a.slice(0, 2)).toEqual(['all', 'time_afternoon'])
  })

  it('옛 캡슐·JAM 태그 4개는 어떤 유저에게도 붙지 않는다', async () => {
    seed('u-old', { chapter: 3, jam: 1200, inv: [10, 20] })
    const tags = await computeUserExposureTags('u-old', now)
    for (const old of REMOVED_TAGS) expect(tags).not.toContain(old)
  })

  it('챕터·정의·인벤토리 표는 호출마다 정해진 횟수만 읽고, 캡슐·지갑 표는 읽지 않는다', async () => {
    seed('u-count', { chapter: 1, jam: 1, inv: [1, 20] })
    fixtures.fromCalls = {}
    await computeUserExposureTags('u-count', now)
    // user_chapters: 구간 태그(chapter_no)와 챕터 진행(getMyChapter)이 각각 한 번씩 읽는다
    expect(fixtures.fromCalls['user_chapters']).toBe(2)
    expect(fixtures.fromCalls['chapter_definitions']).toBe(1)
    expect(fixtures.fromCalls['inventory']).toBe(1)
    expect(fixtures.fromCalls['user_capsules']).toBeUndefined()
    expect(fixtures.fromCalls['jam_wallets']).toBeUndefined()
  })

  it('inventory 조회 오류면 console.error를 남기고 그 태그만 빠진다', async () => {
    seed('u-err-inv', { chapter: 5, jam: 1900, inv: [18, 20] }) // 1900/1980 = 0.95
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    const healthy = pick(await computeUserExposureTags('u-err-inv', now))
    expect(healthy).toEqual(['chapter_4_6', 'chapter_nearly_rise', 'inventory_nearly_full'])

    fixtures.errorTables['inventory'] = 'inventory 실패'
    const tags = pick(await computeUserExposureTags('u-err-inv', now))
    delete fixtures.errorTables['inventory']

    expect(tags).toEqual(['chapter_4_6', 'chapter_nearly_rise'])
    expect(errorSpy).toHaveBeenCalledWith('[getUserInventory] inventory 조회 오류:', 'inventory 실패')
    errorSpy.mockRestore()
  })

  it('챕터 정의를 읽지 못하면 던지지 않고 chapter_nearly_rise만 빠진다(구간 태그는 남는다)', async () => {
    seed('u-def-fail', { chapter: 5, jam: 1900 })
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    fixtures.errorTables['chapter_definitions'] = '실패'
    const tags = pick(await computeUserExposureTags('u-def-fail', now))
    delete fixtures.errorTables['chapter_definitions']
    expect(tags).toEqual(['chapter_4_6'])
    expect(errorSpy).toHaveBeenCalled()
    errorSpy.mockRestore()
  })

  it('user_chapters 조회 오류면 구간 태그와 chapter_nearly_rise가 모두 빠지고 던지지 않는다', async () => {
    seed('u-ch-fail', { chapter: 5, jam: 1900 })
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    fixtures.errorTables['user_chapters'] = '실패'
    const tags = pick(await computeUserExposureTags('u-ch-fail', now))
    delete fixtures.errorTables['user_chapters']
    expect(tags).toEqual([])
    expect(errorSpy).toHaveBeenCalledWith('[getUserChapterNo] user_chapters 조회 오류:', '실패')
    errorSpy.mockRestore()
  })

  it('한 유저는 챕터 구간 1개, chapter_nearly_rise·인벤토리 태그 각 0~1개만 가진다(배타)', async () => {
    const combos: Array<Parameters<typeof seed>[1]> = []
    for (const chapter of [0, 1, 4, 7, 10, 11]) {
      for (const jam of [0, 500, 800, 1000, 5000]) {
        for (const inv of [[20, 20], [18, 20], [10, 20]] as [number, number][]) {
          combos.push({ chapter, jam, inv })
        }
      }
    }
    for (const [i, combo] of combos.entries()) {
      const user = `u-excl-${i}`
      seed(user, combo)
      const tags = pick(await computeUserExposureTags(user, now))
      expect(tags.filter((t) => CHAPTER_TAGS.includes(t)).length).toBeLessThanOrEqual(1)
      expect(tags.filter((t) => t === 'chapter_nearly_rise').length).toBeLessThanOrEqual(1)
      expect(tags.filter((t) => t.startsWith('inventory_')).length).toBeLessThanOrEqual(1)
    }
  })
})

describe('방출 태그 ↔ TODAY_EXPOSURE_TAG_OPTIONS 양쪽 대조 (JAM 2.0 태그)', () => {
  const optionValues = new Set(TODAY_EXPOSURE_TAG_OPTIONS.map((o) => o.value))

  it('입력을 훑어 방출한 새 태그가 모두 선택지에 있고, 새 선택지 7개가 모두 방출 가능하다', () => {
    const emitted = new Set<string>()
    for (let chapter = -1; chapter <= 12; chapter++) {
      const t = chapterBandTag(chapter)
      if (t) emitted.add(t)
    }
    for (let hundredths = -50; hundredths <= 150; hundredths++) {
      const t = chapterNearlyRiseTag(hundredths / 100)
      if (t) emitted.add(t)
    }
    for (let used = 0; used <= 25; used++) {
      const t = inventoryRoomTag({ max_slots: 20, used_slots: used })
      if (t) emitted.add(t)
    }

    for (const tag of emitted) expect(optionValues.has(tag)).toBe(true)
    expect([...emitted].sort()).toEqual([...NEW_TAGS].sort())
    for (const tag of NEW_TAGS) expect(optionValues.has(tag)).toBe(true)
  })

  it('없앤 옛 태그 4개는 선택지에 없다', () => {
    for (const old of REMOVED_TAGS) expect(optionValues.has(old)).toBe(false)
  })

  it('통합 경로로 방출된 모든 태그(기존 태그 포함)가 선택지에 있다', async () => {
    seed2()
    const tags = await computeUserExposureTags('u-opt', new Date('2026-10-27T03:00:00Z'), '2026-10-25T00:00:00Z')
    // 소속 트라이브 태그(tribe_<ID>)는 목록에 없고 형식으로 검사한다 (티켓 20261026_2030 2회차)
    for (const tag of tags) expect(optionValues.has(tag) || isTribeTag(tag)).toBe(true)
    expect(tags).toContain('chapter_nearly_rise')
  })

  function seed2() {
    fixtures.chapters['u-opt'] = { chapter_no: 8, chapter_jam: 3000 } // 3000/3300 = 0.90
    fixtures.inventories['u-opt'] = { used_slots: 19, max_slots: 20 }
  }
})
