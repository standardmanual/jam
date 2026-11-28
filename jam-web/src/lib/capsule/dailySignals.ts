/**
 * 챕터 운영 신호 일일 요약 (티켓 20261127_1745 C12, 상위 20261127_1720. 앞 정의는 20261031_1525)
 *
 * `#jam-alert`에 하루 한 번 올릴 두 값을 읽고 글로 만든다. 읽기 전용이고 DB를 쓰지 않는다. 임계(주의·중단)는 정하지 않았다(오픈 4주 뒤 관찰값으로 정한다, 운영 로직 4.5절).
 * 파일 경로는 그대로 둔다(이름 변경은 D2).
 *
 * - 챕터 오름: `chapter_reward_grants`에서 `created_at`이 어제(KST)인 행 수, 어제 오른 유저 수, 최근 7일(어제까지) 행 수.
 *   한 번의 오름이 보상 행 하나라는 전제다. 이 표는 유저·챕터당 한 행이고, 보상이 없는 챕터는 행이 없을 수 있어 그런 오름은 세지 못한다.
 * - 대기 보상 유저 비율: `status = 'pending'`인 유저 수 ÷ 전체 유저 수(지금 상태)와 대기 중인 보상 행 수.
 *   «막힘»의 정의는 챕터 코드(`lib/chapter/reward/grant.ts`의 `pending` 처리)를 따르고 여기서 새로 정의하지 않는다.
 *
 * 옛 표 `capsule_opens`·`capsule_pending_rewards`는 읽지 않는다. 두 값은 따로 읽고 따로 실패한다(`null`).
 * 유저 ID·이메일 같은 개인 값은 글에 싣지 않는다. 개수와 합만 싣는다.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database.generated'
import { fetchAllRows } from '@/lib/db/fetchAllRows'
import { kstDateString } from '@/lib/notifications/kst'

const LOG = '[chapter-signals]'
const DAY_MS = 24 * 60 * 60 * 1000
const WEEK_DAYS = 7
const UNREAD = '읽지 못했어요'

interface ChapterRisesSignal {
  /** 어제(KST) 생긴 챕터 보상 행 수(= 챕터 오름 수). */
  yesterday: number
  /** 어제 오른 유저 수. */
  yesterdayUsers: number
  /** 어제까지 최근 7일의 챕터 보상 행 수. */
  last7Days: number
}

interface ChapterPendingSignal {
  /** 대기 보상이 하나 이상인 유저 수. */
  pendingUsers: number
  /** 대기 중인 보상 행 수. */
  pendingRows: number
  /** 전체 유저 수. */
  totalUsers: number
}

export interface ChapterDailySignals {
  /** 요약 대상 날짜(KST, `YYYY-MM-DD`). */
  day: string
  rises: ChapterRisesSignal | null
  pending: ChapterPendingSignal | null
}

type Service = SupabaseClient<Database>

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

async function readRises(service: Service, weekStart: string, start: string, end: string): Promise<ChapterRisesSignal> {
  const rows = await fetchAllRows<{ user_id: string; chapter_no: number }>('챕터 오름', ['user_id', 'chapter_no'], () =>
    service.from('chapter_reward_grants').select('user_id, chapter_no').gte('created_at', start).lt('created_at', end)
  )
  const { count, error } = await service
    .from('chapter_reward_grants')
    .select('user_id', { count: 'exact', head: true })
    .gte('created_at', weekStart)
    .lt('created_at', end)
  if (error) throw new Error(error.message)
  return {
    yesterday: rows.length,
    yesterdayUsers: new Set(rows.map((row) => row.user_id)).size,
    last7Days: count ?? 0,
  }
}

async function readPending(service: Service): Promise<ChapterPendingSignal> {
  const rows = await fetchAllRows<{ user_id: string; chapter_no: number }>('대기 보상', ['user_id', 'chapter_no'], () =>
    service.from('chapter_reward_grants').select('user_id, chapter_no').eq('status', 'pending')
  )
  const { count, error } = await service.from('users').select('id', { count: 'exact', head: true })
  if (error) throw new Error(error.message)
  return {
    pendingUsers: new Set(rows.map((row) => row.user_id)).size,
    pendingRows: rows.length,
    totalUsers: count ?? 0,
  }
}

async function attempt<T>(label: string, read: () => Promise<T>): Promise<T | null> {
  try {
    return await read()
  } catch (error) {
    console.error(`${LOG} ${label}을(를) 읽지 못했어요:`, errorText(error))
    return null
  }
}

/** 두 값을 읽는다. 각각 따로 실패하고 못 읽은 항목은 `null`이다. 어제는 `now` 기준 KST 어제 하루다. */
export async function readChapterDailySignals(service: Service, now: Date = new Date()): Promise<ChapterDailySignals> {
  const day = kstDateString(new Date(now.getTime() - DAY_MS))
  const start = new Date(`${day}T00:00:00+09:00`)
  const end = new Date(start.getTime() + DAY_MS)
  const weekStart = new Date(end.getTime() - WEEK_DAYS * DAY_MS)
  const [rises, pending] = await Promise.all([
    attempt('챕터 오름', () => readRises(service, weekStart.toISOString(), start.toISOString(), end.toISOString())),
    attempt('대기 보상 유저', () => readPending(service)),
  ])
  return { day, rises, pending }
}

function fmt(n: number): string {
  return n.toLocaleString('en-US')
}

function risesLine(rises: ChapterRisesSignal | null): string {
  if (!rises) return `챕터 오름: ${UNREAD}`
  return `챕터 오름: 어제 ${fmt(rises.yesterday)}번(${fmt(rises.yesterdayUsers)}명), 최근 7일 ${fmt(rises.last7Days)}번`
}

function pendingLine(pending: ChapterPendingSignal | null): string {
  if (!pending || pending.totalUsers < 1) return `대기 보상 유저 비율: ${UNREAD}`
  const percent = ((pending.pendingUsers / pending.totalUsers) * 100).toFixed(1)
  return `대기 보상 유저 비율: ${fmt(pending.pendingUsers)}명 / 전체 ${fmt(pending.totalUsers)}명 (${percent}%), 대기 중인 보상 ${fmt(pending.pendingRows)}건`
}

/** 두 항목을 모두 못 읽었는지. 그러면 글을 올리지 않는다. */
export function isAllUnread(signals: ChapterDailySignals): boolean {
  const pendingUnread = !signals.pending || signals.pending.totalUsers < 1
  return !signals.rises && pendingUnread
}

/** `#jam-alert`에 올릴 글. 임계는 적지 않는다. 개인 값 없이 개수와 합만 싣는다. */
export function formatChapterDailySignals(signals: ChapterDailySignals): string {
  return [`챕터 운영 신호 · 어제 요약 (${signals.day})`, risesLine(signals.rises), pendingLine(signals.pending)].join('\n')
}
