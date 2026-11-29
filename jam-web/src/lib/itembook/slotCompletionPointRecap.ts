/**
 * 컬렉션 완성 포인트를 알림 활동 결산 «포인트» 꼬리에 합친다 (서버 사이드 전용, 티켓 20261129_1939 2차)
 *
 * 장착 DB 함수(`slot_item_into_book`·`slot_item_into_book_tiered`, 마이그레이션 157·222)는 컬렉션을 새로 완성하면 SQL `award_points`로
 * `item_book_completion_point_reward` 포인트를 직접 지급한다. TS `awardPoints()`를 지나지 않아 `notifyPointChange`가 이 지급을 보지 못한다.
 * 그래서 장착 라우트가 응답 뒤(`after()`)에 이 함수로 «이번 장착에서 새로 생긴 원장 행»을 합산해 결산에 보낸다
 * (선례: `lockedItemFill.ts`의 `recordActivityRecap` 직접 호출).
 *
 * «새로 생긴 행»은 시각이 아니라 장착 전에 읽어 둔 원장 행 id 집합과의 차이로 가린다 — 서버와 DB의 시계 차이에 흔들리지 않고,
 * 같은 요청을 다시 보내거나 이미 완성한 컬렉션을 다시 채워도(DB 함수가 새 행을 만들지 않음) 같은 행을 두 번 합치지 않는다.
 *
 * **어떤 예외도 밖으로 던지지 않는다.** 결산이 실패해도 장착 응답과 포인트 지급은 그대로다.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { recordActivityRecap } from '@/lib/notifications/recap'

const COMPLETION_REASON = 'item_book_completion_point_reward'

async function loadCompletionPointRows(
  supabase: SupabaseClient,
  userId: string,
  itemBookId: string,
): Promise<{ id: string; amount: number }[]> {
  const { data, error } = await supabase
    .from('point_transactions')
    .select('id, amount')
    .eq('user_id', userId)
    .eq('reason', COMPLETION_REASON)
    .eq('source_item_book_id', itemBookId)
  if (error) throw new Error(`point_transactions 조회 실패: ${error.message}`)
  return (data ?? []) as { id: string; amount: number }[]
}

/**
 * 장착 RPC를 부르기 전에, 이 컬렉션에서 이미 지급된 완성 포인트 원장 행 id를 읽어 둔다.
 * 읽지 못하면 null — 이번 지급을 가려낼 수 없으므로 결산에 넣지 않는다(과다 합산보다 누락이 안전하다). 던지지 않는다.
 */
export async function snapshotCompletionPointTxIds(
  supabase: SupabaseClient,
  userId: string,
  itemBookId: string,
): Promise<Set<string> | null> {
  try {
    return new Set((await loadCompletionPointRows(supabase, userId, itemBookId)).map((row) => row.id))
  } catch (e) {
    console.error(`[itembooks/slot] 완성 포인트 원장 사전 조회 실패 — 이번 장착은 결산에 넣지 않는다 (userId: ${userId}, itemBookId: ${itemBookId}):`, e)
    return null
  }
}

/**
 * 장착이 성공한 뒤, 사전 조회(`before`)에 없던 완성 포인트 행의 합(양수만)을 결산 꼬리로 보낸다.
 * `couldHavePaid`가 false면(등급형에서 새로 완성한 등급이 없음, 옛 컬렉션에서 장착 전에 이미 완성함) 읽지 않는다.
 */
export async function recordSlotCompletionPointRecap(
  supabase: SupabaseClient,
  input: { userId: string; itemBookId: string; before: Set<string> | null; couldHavePaid: boolean },
): Promise<void> {
  const { userId, itemBookId, before, couldHavePaid } = input
  if (!before || !couldHavePaid) return
  try {
    const rows = await loadCompletionPointRows(supabase, userId, itemBookId)
    const points = rows.filter((row) => !before.has(row.id) && row.amount > 0).reduce((sum, row) => sum + row.amount, 0)
    if (points > 0) await recordActivityRecap(userId, { points }, { client: supabase })
  } catch (e) {
    console.error(`[itembooks/slot] 완성 포인트 결산 기록 실패 — 장착과 지급은 유지한다 (userId: ${userId}, itemBookId: ${itemBookId}):`, e)
  }
}
