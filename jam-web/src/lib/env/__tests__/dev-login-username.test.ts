/**
 * 개발 로그인 계정의 username 채우기 (티켓 20261130_1727)
 *
 * 고정하는 것
 *  - username이 NULL일 때만 `dev.tester`를 `username IS NULL` 조건과 함께 쓴다(`assigned`).
 *  - 이미 있으면 update를 부르지 않는다(`kept`).
 *  - 읽기 오류·행 없음·쓰기 오류·예외는 던지지 않고 `skipped`를 돌려준다.
 *
 * 실제 공용 DB는 호출하지 않는다 — 가짜 클라이언트만 쓴다.
 *
 * 실행: cd jam-web && npx vitest run src/lib/env/__tests__/dev-login-username.test.ts
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import { ensureDevLoginUsername } from '../dev-login-username'
import { DEV_LOGIN_USERNAME } from '../test-accounts'

const USER_ID = '00000000-0000-0000-0000-000000000001'

interface Scenario {
  read?: { data: { username: string | null } | null; error: { message: string } | null }
  update?: { error: { message: string } | null }
  throwOnRead?: boolean
}

function makeFake(scenario: Scenario) {
  const updates: { payload: unknown; eqs: Record<string, unknown>; isNulls: string[] }[] = []
  const supabase = {
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => {
            if (scenario.throwOnRead) throw new Error('network down')
            return scenario.read ?? { data: { username: null }, error: null }
          },
        }),
      }),
      update: (payload: unknown) => {
        const entry = { payload, eqs: {} as Record<string, unknown>, isNulls: [] as string[] }
        updates.push(entry)
        const chain = {
          eq: (col: string, val: unknown) => {
            entry.eqs[col] = val
            return chain
          },
          is: async (col: string, val: unknown) => {
            if (val === null) entry.isNulls.push(col)
            return scenario.update ?? { error: null }
          },
        }
        return chain
      },
    }),
  } as unknown as SupabaseClient
  return { supabase, updates }
}

describe('ensureDevLoginUsername', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(console, 'info').mockImplementation(() => {})
  })

  it('assigned: username이 NULL이면 dev.tester를 username IS NULL 조건과 함께 쓴다', async () => {
    const { supabase, updates } = makeFake({})
    await expect(ensureDevLoginUsername(supabase, USER_ID)).resolves.toBe('assigned')
    expect(updates).toHaveLength(1)
    expect(updates[0].payload).toEqual({ username: DEV_LOGIN_USERNAME })
    expect(DEV_LOGIN_USERNAME).toBe('dev.tester')
    expect(updates[0].eqs).toEqual({ id: USER_ID })
    expect(updates[0].isNulls).toEqual(['username'])
  })

  it('kept: 이미 username이 있으면 update를 부르지 않는다', async () => {
    const { supabase, updates } = makeFake({ read: { data: { username: 'someone' }, error: null } })
    await expect(ensureDevLoginUsername(supabase, USER_ID)).resolves.toBe('kept')
    expect(updates).toHaveLength(0)
  })

  it('skipped: 읽기 오류', async () => {
    const { supabase, updates } = makeFake({ read: { data: null, error: { message: 'boom' } } })
    await expect(ensureDevLoginUsername(supabase, USER_ID)).resolves.toBe('skipped')
    expect(updates).toHaveLength(0)
  })

  it('skipped: users 행 없음', async () => {
    const { supabase, updates } = makeFake({ read: { data: null, error: null } })
    await expect(ensureDevLoginUsername(supabase, USER_ID)).resolves.toBe('skipped')
    expect(updates).toHaveLength(0)
  })

  it('skipped: 쓰기 오류(유일성 위반 포함)', async () => {
    const { supabase } = makeFake({ update: { error: { message: 'duplicate key' } } })
    await expect(ensureDevLoginUsername(supabase, USER_ID)).resolves.toBe('skipped')
  })

  it('skipped: 예외가 나도 던지지 않는다', async () => {
    const { supabase } = makeFake({ throwOnRead: true })
    await expect(ensureDevLoginUsername(supabase, USER_ID)).resolves.toBe('skipped')
  })
})
