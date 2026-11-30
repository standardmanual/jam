/**
 * 개발 로그인 계정의 username 채우기 — 서버 전용 (티켓 20261130_1727)
 *
 * `/api/dev-login`이 계정을 새로 만들면 `users.username`이 NULL로 남아, `/profile`이 `/onboarding`으로 보내고
 * 트라이브가 있어 다시 `/`로 넘어가 프로필 화면에 닿지 못한다. 그래서 로그인 라우트가 세션을 만든 뒤
 * **이 계정의 `username`이 비어 있을 때만** 시드 값(`DEV_LOGIN_USERNAME`)을 채운다.
 *
 * - 이미 값이 있으면 건드리지 않는다.
 * - 읽기 실패·행 없음·쓰기 실패(다른 계정과의 유일성 위반 포함)는 로그만 남기고 `skipped`를 돌려준다. 로그인을 막지 않는다.
 * - 쓰기는 `username IS NULL` 조건을 함께 건다. 읽은 뒤 다른 곳에서 채워졌다면 덮어쓰지 않는다.
 *
 * 환경 게이트(`isStagingOrDevEnv`, 프로덕션은 404) 뒤에서만 불린다. service_role 클라이언트로 쓴다.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { DEV_LOGIN_USERNAME } from './test-accounts'

export type DevLoginUsernameResult =
  /** 이미 username이 있어 건드리지 않았다 */
  | 'kept'
  /** 비어 있어 시드 값을 채웠다 */
  | 'assigned'
  /** 읽기·쓰기 실패나 `users` 행 없음으로 채우지 않았다(로그인은 계속한다) */
  | 'skipped'

export async function ensureDevLoginUsername(supabase: SupabaseClient, userId: string): Promise<DevLoginUsernameResult> {
  try {
    const { data: userRow, error: userError } = await supabase.from('users').select('username').eq('id', userId).maybeSingle()
    if (userError) {
      console.error('[JAM!][dev-login] 테스트 계정 username 조회 실패:', userError.message)
      return 'skipped'
    }
    if (!userRow) {
      console.info('[JAM!][dev-login] 테스트 계정의 users 행이 없어 username을 채우지 않음')
      return 'skipped'
    }
    const current = (userRow as { username?: string | null }).username
    if (typeof current === 'string' && current.length > 0) return 'kept'

    const { error: updateError } = await supabase
      .from('users')
      .update({ username: DEV_LOGIN_USERNAME })
      .eq('id', userId)
      .is('username', null)
    if (updateError) {
      console.error('[JAM!][dev-login] 테스트 계정 username 채우기 실패:', updateError.message)
      return 'skipped'
    }
    return 'assigned'
  } catch (err) {
    console.error('[JAM!][dev-login] 테스트 계정 username 처리 중 오류:', err)
    return 'skipped'
  }
}
