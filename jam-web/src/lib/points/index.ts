/**
 * 잼 포인트 모듈 (Phase 12, 1a단계) — 서버 사이드 전용
 *
 * 잔액 변경의 유일한 경로는 award_points() RPC다. 이 파일의 awardPoints()는
 * 그 RPC를 감싸는 얇은 헬퍼이며, point_wallets/point_transactions/point_treasury에
 * 직접 INSERT/UPDATE를 흩어놓지 않는다.
 */
import { createServiceClient } from '@/lib/supabase/server'
import { logEngineDecision } from '@/lib/engine-log'
import { createNotification } from '@/lib/notifications'
import { recordActivityRecap } from '@/lib/notifications/recap'
import { parseAdminDeductResult } from '@/lib/points/deduct-contract'
import type { PointReason, PointTransactionRow } from '@/types/database'
import type { Database } from '@/types/database.generated'

/**
 * `award_points` RPC 인자 타입.
 *
 * DB 함수는 선택 인자를 `DEFAULT NULL`로 선언하는데(migrations/080), 생성 타입은 그것을
 * `p_source_badge_id?: string`(옵셔널 · null 불허)로 옮긴다. 그래서 지금 코드처럼 명시적 null을
 * 넘기면 타입에서 막힌다. PostgREST에서 "null 전달"과 "인자 생략"은 둘 다 DEFAULT NULL과 같은
 * 결과이므로 어느 쪽도 동작은 같지만, 이 티켓(20260831_1213)은 타입 계층만 손대는 작업이라
 * 실제로 보내는 값(null)을 그대로 두고 타입 쪽을 null 허용으로 넓힌다.
 *
 * 키 집합은 생성 타입에서 파생되므로 **인자 이름 오타는 여전히 컴파일 오류로 잡힌다.**
 */
type AwardPointsArgs = Database['public']['Functions']['award_points']['Args']
type AwardPointsArgsAllowingNull = { [K in keyof AwardPointsArgs]: AwardPointsArgs[K] | null }

export interface AwardPointsOptions {
  sourceBadgeId?: string | null
  sourceMissionId?: string | null
  adminReasonLabel?: string | null
  adminReasonNote?: string | null
}

/**
 * 포인트 지급/차감. 원장·잔액·treasury를 award_points RPC 하나의 트랜잭션으로 갱신.
 *
 * - amount === 0 이면 아무것도 하지 않고 null 반환(빈 원장 행 방지).
 *   배지/미션의 point_reward/reward_points가 0인 경우가 이에 해당.
 * - amount > 0 적립, amount < 0 차감.
 * - 실패 시 예외를 던지지 않고 null 반환 + 에러 로그 + engine_decision_log 기록
 *   (호출부가 배지 발급 등 본 흐름을 계속 이어갈 수 있도록 — 지급 실패는 수동
 *   재처리 대상). 호출부 6곳(배지·드랍·미션·조합·어드민)이 각자 실패를 감지해
 *   기록할 필요 없이 이 함수 한 곳에서 전부 커버한다.
 */
export async function awardPoints(
  userId: string,
  amount: number,
  reason: PointReason,
  options: AwardPointsOptions = {}
): Promise<PointTransactionRow | null> {
  if (!Number.isInteger(amount)) {
    console.error(`[points] awardPoints: amount는 정수여야 합니다 (받은 값: ${amount})`)
    return null
  }
  // 0원 지급은 원장 행을 만들지 않는다 (빈 내역 방지)
  if (amount === 0) return null

  const supabase = createServiceClient()
  const rpcArgs: AwardPointsArgsAllowingNull = {
    p_user_id: userId,
    p_amount: amount,
    p_reason: reason,
    p_source_badge_id: options.sourceBadgeId ?? null,
    p_source_mission_id: options.sourceMissionId ?? null,
    p_admin_reason_label: options.adminReasonLabel ?? null,
    p_admin_reason_note: options.adminReasonNote ?? null,
  }
  const { data, error } = await supabase.rpc('award_points', rpcArgs as AwardPointsArgs)

  if (error) {
    console.error(
      `[points] awardPoints 실패 — userId: ${userId}, amount: ${amount}, reason: ${reason}:`,
      error
    )
    await logEngineDecision('points', 'point_award_failed', userId, {
      amount,
      reason,
      sourceBadgeId: options.sourceBadgeId ?? null,
      sourceMissionId: options.sourceMissionId ?? null,
      dbError: error.message ?? String(error),
    })
    return null
  }

  await notifyPointChange(userId, amount, reason, options)

  return data as PointTransactionRow
}

export interface DeductPointsByAdminOptions {
  /** 사유 라벨(ADMIN_REASONS 값) — 검증은 호출부(`validateAdminGrantInput`) 몫이다 */
  label?: string | null
  note?: string | null
}

/** 어드민 회수의 결과. 성공이거나 잔액 부족 거절이다(그 밖의 실패는 null). */
export type DeductPointsByAdminOutcome =
  | { ok: true; transactionId: string; balance: number }
  | { ok: false; error: 'insufficient_balance'; balance: number; requested: number }

/**
 * 어드민 포인트 회수 — 잔액이 0 아래로 내려가지 않게 `admin_deduct_points` RPC를 부른다.
 * (티켓 20261019_1314, 운영 로직 14.2절, 마이그레이션 252)
 *
 * `amount`는 회수할 양(양수)이다. 부호가 붙은 지급/회수 금액이 아니다.
 * RPC가 지갑 행을 잠그고 잔액을 검사해 모자라면 아무것도 바꾸지 않고 거절을 돌려준다.
 *
 * - 성공: `admin_points_changed` 알림을 `awardPoints`와 같은 방식으로 보내고 결과를 돌려준다.
 * - 거절(`insufficient_balance`): 알림 없이 결과로 돌려준다. 오류가 아니라 정상 응답이다.
 * - 그 밖의 실패(RPC 오류, 계약 밖 응답, `invalid_amount`): null. 성공으로 보지 않으며
 *   `engine_decision_log`(`point_award_failed`)에 남긴다.
 *
 * 지급(양수)은 이 함수가 아니라 `awardPoints`를 쓴다.
 */
export async function deductPointsByAdmin(
  userId: string,
  amount: number,
  options: DeductPointsByAdminOptions = {}
): Promise<DeductPointsByAdminOutcome | null> {
  if (!Number.isInteger(amount) || amount <= 0) {
    console.error(`[points] deductPointsByAdmin: amount는 양의 정수여야 합니다 (받은 값: ${amount})`)
    return null
  }

  const supabase = createServiceClient()
  const { data, error } = await supabase.rpc('admin_deduct_points', {
    p_user_id: userId,
    p_amount: amount,
    p_admin_reason_label: options.label ?? undefined,
    p_admin_reason_note: options.note ?? undefined,
  })

  const logFailure = async (detail: Record<string, unknown>) => {
    await logEngineDecision('points', 'point_award_failed', userId, {
      amount: -amount,
      reason: 'admin_deduct',
      ...detail,
    })
  }

  if (error) {
    console.error(`[points] deductPointsByAdmin 실패 — userId: ${userId}, amount: ${amount}:`, error)
    await logFailure({ dbError: error.message ?? String(error) })
    return null
  }

  const result = parseAdminDeductResult(data)
  if (!result) {
    console.error(`[points] deductPointsByAdmin: 계약 밖 응답 — userId: ${userId}, amount: ${amount}:`, data)
    await logFailure({ contractViolation: true })
    return null
  }

  if (!result.ok) {
    if (result.error === 'insufficient_balance') return result
    // invalid_amount — 위 가드를 통과한 금액에 대해 나오면 안 되는 응답이다
    console.error(`[points] deductPointsByAdmin: invalid_amount — userId: ${userId}, amount: ${amount}`)
    await logFailure({ rpcError: result.error })
    return null
  }

  await notifyPointChange(userId, -amount, 'admin_deduct', {
    adminReasonLabel: options.label ?? null,
    adminReasonNote: options.note ?? null,
  })

  return result
}

/**
 * 활동 결산의 포인트 꼬리로 보내는 적립 reason. 운영진 지급(`admin_grant`)은 #44가 따로 있다.
 * `item_book_completion_point_reward`는 일부러 넣지 않았다 — 이 지급은 장착 DB 함수(마이그레이션 157·222)가 SQL `award_points`로 직접 하므로
 * `awardPoints()`를 지나지 않아 여기에 도달하지 못한다. 결산은 장착 라우트가 합친다(`lib/itembook/slotCompletionPointRecap.ts`, 티켓 20261129_1939 2차).
 */
const POINT_RECAP_REASONS: ReadonlySet<PointReason> = new Set<PointReason>([
  'badge_point_reward',
  'mission_point_reward',
  'combine_fail_reward',
  'combine_recipe_reward',
])

/**
 * 소식 #5(포인트 적립) / #44(운영진 지급·차감) — 티켓 20260824_019
 *
 * 포인트 지급 경로 6곳(배지·드랍·미션·조합·어드민)이 전부 awardPoints()를 지나므로
 * 여기 한 곳에 심으면 호출부를 손대지 않아도 된다.
 *
 * - #5(활동 결산의 포인트 꼬리)는 `POINT_RECAP_REASONS`의 양수 적립이 모두 대상이다 —
 *   배지(미션 경유 포함)·미션·믹스 포인트(컬렉션 완성 포인트는 장착 라우트가 따로 합친다). 미션 완료 소식(#22)은 R4에 따라
 *   보상을 문구에 싣지 않으므로 미션 경유분을 빼면 그 포인트는 어느 알림에도 나오지 않는다.
 *   미션 1건에서 `mission_point_reward`와 `badge_point_reward` 두 지급이 나도 각각 따로 받은
 *   포인트라 하루 결산에 합산된다(이중 계산이 아니다). `admin_grant`는 #44가 따로 있어 제외한다.
 * - #5는 하루 단위 묶음이라 `amount`를 합산해야 한다 — `sumKeys`로 DB에서 더한다.
 *   (KST 기준. UTC로 두면 KST 09:00에 날짜가 바뀌어 아침·저녁 포인트가 갈라진다)
 * - #44는 되돌릴 수 없는 사건이라 압축하지 않는다(L1). `group_key`는 NULL.
 */
async function notifyPointChange(
  userId: string,
  amount: number,
  reason: PointReason,
  options: AwardPointsOptions
): Promise<void> {
  if (amount > 0 && POINT_RECAP_REASONS.has(reason)) {
    // 20260827_014 — 독립 행(#5)을 없애고 ① 활동 결산의 **문장 꼬리**로 흡수한다.
    // "오늘 획득한 배지로 250 포인트를 획득했어요"가 배지 소식과 따로 뜨던 것을
    // "배지 5개와 250 포인트를 획득했어요" 한 줄로 합친다(A2·C3·D1).
    await recordActivityRecap(userId, { points: amount })
    return
  }

  if (reason === 'admin_grant' || reason === 'admin_deduct') {
    await createNotification({
      userId,
      type: 'admin_points_changed',
      payload: {
        amount: Math.abs(amount),
        direction: reason === 'admin_grant' ? 'grant' : 'deduct',
        reason: options.adminReasonLabel ?? null,
      },
    })
  }
}

/** 유저의 현재 잔액. 지갑이 아직 없으면(포인트를 한 번도 받은 적 없으면) 0. */
export async function getWallet(userId: string): Promise<number> {
  const supabase = createServiceClient()
  const { data, error } = await supabase
    .from('point_wallets')
    .select('balance')
    .eq('user_id', userId)
    .maybeSingle()

  if (error) {
    console.error(`[points] getWallet 실패 — userId: ${userId}:`, error)
    return 0
  }
  return (data as { balance: number } | null)?.balance ?? 0
}

export interface TransactionPage {
  items: PointTransactionRow[]
  /** 다음 페이지 커서(마지막 항목 created_at). null이면 더 없음. */
  nextCursor: string | null
}

/**
 * 유저의 포인트 내역 (최신순, 커서 기반 페이지네이션).
 * cursor는 이전 페이지 마지막 항목의 created_at (그보다 오래된 것부터).
 */
export async function listTransactions(
  userId: string,
  cursor?: string | null,
  limit = 20
): Promise<TransactionPage> {
  const supabase = createServiceClient()
  let query = supabase
    .from('point_transactions')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit + 1)

  if (cursor) query = query.lt('created_at', cursor)

  const { data, error } = await query
  if (error) {
    console.error(`[points] listTransactions 실패 — userId: ${userId}:`, error)
    return { items: [], nextCursor: null }
  }

  const rows = (data ?? []) as PointTransactionRow[]
  const hasMore = rows.length > limit
  const items = hasMore ? rows.slice(0, limit) : rows
  const nextCursor = hasMore ? items[items.length - 1].created_at : null
  return { items, nextCursor }
}
