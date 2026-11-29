/**
 * 챕터 운영 신호 일일 요약 (티켓 20261127_1745 C12, 앞 정의는 20261031_1525)
 *
 * - 읽기: 어제(KST) 구간의 챕터 오름 행 수·유저 수, 최근 7일(어제까지) 행 수, 대기 보상 유저 수·행 수·챕터가 있는 유저 수·가장 오래된 대기 일수, 항목별 독립 실패. 옛 표(`capsule_opens`·`capsule_pending_rewards`)는 읽지 않는다
 * - 글: 못 읽은 항목은 «읽지 못했어요», 유저 0명, «캡슐»·소멸 말 없음, 임계 숫자·개인 값 없음
 *
 * 실행: cd jam-web && npx vitest run src/lib/capsule/__tests__/dailySignals.test.ts
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database.generated'
import { formatChapterDailySignals, isAllUnread, readChapterDailySignals, type ChapterDailySignals } from '../dailySignals'

type Row = Record<string, unknown>
type Call = { table: string; method: string; args: unknown[] }
interface TableFake {
  /** 페이지로 돌려줄 행. 함수면 그 쿼리에 걸린 필터 호출을 받아 행을 고른다. */
  rows?: Row[] | ((filters: Call[]) => Row[])
  /** `.range()`와 건수 조회가 돌려줄 오류. */
  error?: string
  /** 건수(`head`) 조회 결과. 함수면 필터 호출을 받아 고른다. */
  count?: number | ((filters: Call[]) => number)
}

/** 쿼리 빌더 대역. 필터 호출은 기록하고, `head` 조회는 기다릴 수 있는 빌더로 건수를 돌려준다. */
function fakeService(tables: Record<string, TableFake>) {
  const calls: Call[] = []
  const service = {
    from(table: string) {
      const fake = tables[table] ?? {}
      const mine: Call[] = []
      let head = false
      const builder: Record<string, unknown> = {}
      for (const method of ['select', 'eq', 'not', 'gte', 'lt', 'order']) {
        builder[method] = (...args: unknown[]) => {
          const call = { table, method, args }
          calls.push(call)
          mine.push(call)
          if (method === 'select' && (args[1] as { head?: boolean } | undefined)?.head) head = true
          return builder
        }
      }
      builder.then = (resolve: (value: unknown) => unknown) => {
        if (!head) return resolve(undefined)
        const count = typeof fake.count === 'function' ? fake.count(mine) : (fake.count ?? null)
        return resolve({ count, error: fake.error ? { message: fake.error } : null })
      }
      builder.range = (from: number, to: number) => {
        const all = typeof fake.rows === 'function' ? fake.rows(mine) : (fake.rows ?? [])
        return Promise.resolve({ data: fake.error ? null : all.slice(from, to + 1), error: fake.error ? { message: fake.error } : null })
      }
      return builder
    },
  }
  return { service: service as unknown as SupabaseClient<Database>, calls }
}

// 2026-10-31 00:10 UTC = KST 09:10 → 어제(KST)는 10-30(금).
const NOW = new Date('2026-10-31T00:10:00Z')

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

/** 챕터 보상 표 대역: 상태 필터면 대기 행, 아니면 어제 행. 건수는 7일 값. */
function grants(overrides: Partial<TableFake> = {}): TableFake {
  return {
    rows: (filters) =>
      filters.some((c) => c.method === 'eq' && c.args[0] === 'status')
        ? [
            { user_id: 'u1', chapter_no: 2, created_at: '2026-10-29T10:00:00Z' },
            { user_id: 'u1', chapter_no: 3, created_at: '2026-10-28T03:00:00Z' },
            { user_id: 'u3', chapter_no: 2, created_at: '2026-10-30T01:00:00Z' },
          ]
        : [
            { user_id: 'u1', chapter_no: 2 },
            { user_id: 'u2', chapter_no: 4 },
            { user_id: 'u2', chapter_no: 5 },
            { user_id: 'u4', chapter_no: 1 },
          ],
    count: 31,
    ...overrides,
  }
}

describe('readChapterDailySignals', () => {
  it('어제(KST) 구간으로 챕터 오름을 묻고 행 수·유저 수·7일 합과 대기 보상 유저를 센다', async () => {
    const { service, calls } = fakeService({ chapter_reward_grants: grants(), user_chapters: { count: 40 } })
    const signals = await readChapterDailySignals(service, NOW)

    expect(signals.day).toBe('2026-10-30')
    expect(signals.rises).toEqual({ yesterday: 4, yesterdayUsers: 3, last7Days: 31 })
    expect(signals.pending).toEqual({ pendingUsers: 2, pendingRows: 3, chapterUsers: 40, oldestPendingDays: 3 })

    // 분모는 챕터가 있는 유저(chapter_no가 NULL이 아닌 user_chapters 행)다
    const notNull = calls.find((c) => c.table === 'user_chapters' && c.method === 'not')
    expect(notNull?.args).toEqual(['chapter_no', 'is', null])

    // 어제 KST 하루 = 10-29 15:00Z ~ 10-30 15:00Z, 최근 7일 = 10-24 15:00Z ~ 10-30 15:00Z
    const gte = calls.filter((c) => c.method === 'gte').map((c) => c.args)
    const lt = calls.filter((c) => c.method === 'lt').map((c) => c.args)
    expect(gte).toContainEqual(['created_at', '2026-10-29T15:00:00.000Z'])
    expect(gte).toContainEqual(['created_at', '2026-10-23T15:00:00.000Z'])
    expect(lt).toEqual([['created_at', '2026-10-30T15:00:00.000Z'], ['created_at', '2026-10-30T15:00:00.000Z']])
  })

  it('옛 캡슐 표와 JAM 소멸 표는 읽지 않고 결과에도 소멸 값이 없다', async () => {
    const { service, calls } = fakeService({ chapter_reward_grants: { rows: [], count: 0 }, user_chapters: { count: 1 } })
    const signals = await readChapterDailySignals(service, NOW)
    const tables = new Set(calls.map((c) => c.table))
    expect(tables).toEqual(new Set(['chapter_reward_grants', 'user_chapters']))
    expect(signals).not.toHaveProperty('forfeit')
    expect(signals).not.toHaveProperty('opens')
  })

  it('한 항목이 실패해도 나머지는 읽는다', async () => {
    const { service } = fakeService({ chapter_reward_grants: grants({ error: 'boom' }), user_chapters: { count: 10 } })
    const signals = await readChapterDailySignals(service, NOW)
    expect(signals.rises).toBeNull()
    // 대기 보상도 같은 표를 읽으므로 같이 실패한다
    expect(signals.pending).toBeNull()
  })

  it('대기 항목만 실패하면 오름은 읽는다', async () => {
    const { service } = fakeService({ chapter_reward_grants: grants(), user_chapters: { error: 'boom' } })
    const signals = await readChapterDailySignals(service, NOW)
    expect(signals.rises).toEqual({ yesterday: 4, yesterdayUsers: 3, last7Days: 31 })
    expect(signals.pending).toBeNull()
  })

  it('오른 유저가 없으면 모두 0이다', async () => {
    const { service } = fakeService({ chapter_reward_grants: { rows: [], count: 0 }, user_chapters: { count: 5 } })
    const signals = await readChapterDailySignals(service, NOW)
    expect(signals.rises).toEqual({ yesterday: 0, yesterdayUsers: 0, last7Days: 0 })
    expect(signals.pending).toEqual({ pendingUsers: 0, pendingRows: 0, chapterUsers: 5, oldestPendingDays: null })
  })

  it('대기가 없으면 가장 오래된 대기 일수는 null이다', async () => {
    const { service } = fakeService({ chapter_reward_grants: { rows: [], count: 0 }, user_chapters: { count: 2 } })
    const signals = await readChapterDailySignals(service, NOW)
    expect(signals.pending?.oldestPendingDays).toBeNull()
  })

  it('가장 오래된 대기 일수는 KST 날짜 차다(UTC로는 같은 날이어도 KST로 하루 차이)', async () => {
    // NOW = KST 10-31 09:10. 10-29 14:59Z = KST 10-29 23:59 → 2일, 10-29 15:00Z = KST 10-30 00:00 → 1일
    const at = (created_at: string) => ({ ...grants(), rows: () => [{ user_id: 'u1', chapter_no: 2, created_at }] })
    const a = await readChapterDailySignals(fakeService({ chapter_reward_grants: at('2026-10-29T14:59:00Z'), user_chapters: { count: 2 } }).service, NOW)
    const b = await readChapterDailySignals(fakeService({ chapter_reward_grants: at('2026-10-29T15:00:00Z'), user_chapters: { count: 2 } }).service, NOW)
    expect(a.pending?.oldestPendingDays).toBe(2)
    expect(b.pending?.oldestPendingDays).toBe(1)
  })

  it('챕터가 있는 유저 수 조회가 실패해도 오름 값은 남는다', async () => {
    const { service } = fakeService({ chapter_reward_grants: grants(), user_chapters: { error: 'boom' } })
    const signals = await readChapterDailySignals(service, NOW)
    expect(signals.rises).toEqual({ yesterday: 4, yesterdayUsers: 3, last7Days: 31 })
    expect(signals.pending).toBeNull()
  })
})

function signals(overrides: Partial<ChapterDailySignals> = {}): ChapterDailySignals {
  return {
    day: '2026-10-30',
    rises: { yesterday: 12, yesterdayUsers: 9, last7Days: 70 },
    pending: { pendingUsers: 5, pendingRows: 6, chapterUsers: 200, oldestPendingDays: 3 },
    ...overrides,
  }
}

describe('formatChapterDailySignals', () => {
  it('챕터 오름과 대기 보상 유저 두 줄만 있고 «캡슐»·소멸 말이 없다', () => {
    const text = formatChapterDailySignals(signals())
    const lines = text.split('\n')
    expect(lines).toHaveLength(3)
    expect(lines[0]).toBe('챕터 운영 신호 · 어제 요약 (2026-10-30)')
    expect(text).not.toContain('캡슐')
    expect(text).not.toContain('소멸')
    expect(lines[1]).toBe('챕터 오름: 어제 12번(9명), 최근 7일 70번')
    expect(lines[2]).toBe('대기 보상 유저 비율: 5명 / 챕터가 있는 유저 200명 (2.5%), 대기 중인 보상 6건, 가장 오래된 대기 3일째')
  })

  it('못 읽은 항목은 «읽지 못했어요»로 적고 나머지는 적는다', () => {
    const lines = formatChapterDailySignals(signals({ rises: null })).split('\n')
    expect(lines[1]).toBe('챕터 오름: 읽지 못했어요')
    expect(lines[2]).toContain('5명 / 챕터가 있는 유저 200명')
  })

  it('대기가 없으면 «가장 오래된 대기 없음»으로 적는다', () => {
    const text = formatChapterDailySignals(signals({ pending: { pendingUsers: 0, pendingRows: 0, chapterUsers: 2, oldestPendingDays: null } }))
    expect(text.split('\n')[2]).toBe('대기 보상 유저 비율: 0명 / 챕터가 있는 유저 2명 (0.0%), 대기 중인 보상 0건, 가장 오래된 대기 없음')
  })

  it('값이 모두 0이어도 챕터가 있는 유저 수가 글에 있고, 0명이면 비율 없이 적는다', () => {
    const text = formatChapterDailySignals(signals({ pending: { pendingUsers: 0, pendingRows: 0, chapterUsers: 0, oldestPendingDays: null } }))
    expect(text.split('\n')[2]).toBe('대기 보상 유저 비율: 0명 / 챕터가 있는 유저 0명, 대기 중인 보상 0건, 가장 오래된 대기 없음')
    expect(text).not.toContain('NaN')
  })

  it('두 항목을 모두 못 읽었을 때만 isAllUnread다', () => {
    expect(isAllUnread(signals({ rises: null, pending: null }))).toBe(true)
    expect(isAllUnread(signals({ rises: null }))).toBe(false)
    expect(isAllUnread(signals({ pending: null }))).toBe(false)
  })

  it('임계 말과 개인 값이 글에 없다', () => {
    const text = formatChapterDailySignals(signals())
    expect(text).not.toMatch(/임계|주의|중단|이상이면/)
    expect(text).not.toMatch(/@|[0-9a-f]{8}-[0-9a-f]{4}-/)
  })
})
