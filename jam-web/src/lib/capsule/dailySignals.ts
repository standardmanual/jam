/**
 * 챕터 운영 신호 일일 요약 (티켓 20261127_1745 C12, 상위 20261127_1720. 앞 정의는 20261031_1525)
 *
 * `#jam-alert`에 하루 한 번 올릴 두 값을 읽고 글로 만든다. 읽기 전용이고 DB를 쓰지 않는다. 임계(주의·중단)는 정하지 않았다(오픈 4주 뒤 관찰값으로 정한다, 운영 로직 4.5절).
 * 파일 경로는 그대로 둔다(이름 변경은 D2).
 *
 * - 챕터 오름: `chapter_reward_grants`에서 `created_at`이 어제(KST)인 행 수, 어제 오른 유저 수, 최근 7일(어제까지) 행 수.
 *   한 번의 오름이 보상 행 하나라는 전제다. 이 표는 유저·챕터당 한 행이고, 보상이 없는 챕터는 행이 없을 수 있어 그런 오름은 세지 못한다.
 * - 대기 보상 유저 비율: `status = 'pending'`인 유저 수 ÷ 챕터가 있는 유저 수(`user_chapters.chapter_no`가 NULL이 아닌 행, 지금 상태),
 *   대기 중인 보상 행 수, 가장 오래된 대기 행의 경과 일수(KST 날짜 차). 챕터가 있는 유저 수를 글에 같이 보여서, 값이 전부 0이어도 «조용함»인지
 *   «쓰기 끊김»인지 읽히게 한다. «막힘»의 정의는 챕터 코드(`lib/chapter/reward/grant.ts`의 `pending` 처리)를 따르고 여기서 새로 정의하지 않는다.
 *
 * 한계(카즈하 확인, 2026-11-29):
 * - 보상 기록 기준이다. «챕터 오름»은 실제 오름 시각이 아니라 `chapter_reward_grants` 행 생성 시각이라, 추첨이 건너뛰어지면(후보 없음, 소속 트라이브 없음) 오름이 세지지 않고
 *   재시도 뒤에는 다른 날짜로 잡힌다. 챕터 1 시작은 보상이 없어 의도적으로 제외된다.
 * - 오픈 직후 며칠은 이관분이 몰려 보인다. 이관(C1b)은 보상 행을 만들지 않고 C3b가 오픈 뒤 첫 동기화에서 만들어서 «어제 N번»이 급증처럼 보인다. 이관분을 따로 빼지는 않는다.
 * - 옛 대기 보상(`capsule_pending_rewards`) 잔여 유저는 포함하지 않는다(잔여가 0이 되면 이 줄을 지운다).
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
  /** 챕터가 있는 유저 수(`user_chapters.chapter_no`가 NULL이 아닌 행). 대기 보상 유저 비율의 분모. */
  chapterUsers: number
  /** 가장 오래된 대기 행이 생긴 지 지난 일수(KST 날짜 차). 대기가 없으면 `null`. */
  oldestPendingDays: number | null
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

async function readPending(service: Service, now: Date): Promise<ChapterPendingSignal> {
  const rows = await fetchAllRows<{ user_id: string; chapter_no: number; created_at: string }>(
    '대기 보상',
    ['user_id', 'chapter_no'],
    () => service.from('chapter_reward_grants').select('user_id, chapter_no, created_at').eq('status', 'pending')
  )
  const { count, error } = await service.from('user_chapters').select('user_id', { count: 'exact', head: true }).not('chapter_no', 'is', null)
  if (error) throw new Error(error.message)
  let oldest: string | null = null
  for (const row of rows) if (oldest === null || row.created_at < oldest) oldest = row.created_at
  return {
    pendingUsers: new Set(rows.map((row) => row.user_id)).size,
    pendingRows: rows.length,
    chapterUsers: count ?? 0,
    oldestPendingDays: oldest === null ? null : pendingAgeDays(oldest, now),
  }
}

/** 대기 행이 생긴 날(KST)부터 오늘(KST)까지의 날짜 차. 시계가 어긋나 음수가 나오면 0으로 둔다. */
function pendingAgeDays(createdAt: string, now: Date): number {
  const today = Date.parse(`${kstDateString(now)}T00:00:00Z`)
  const created = Date.parse(`${kstDateString(new Date(createdAt))}T00:00:00Z`)
  return Math.max(0, Math.round((today - created) / DAY_MS))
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
    attempt('대기 보상 유저', () => readPending(service, now)),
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
  if (!pending) return `대기 보상 유저 비율: ${UNREAD}`
  // 챕터가 있는 유저가 0명이면 비율을 낼 수 없다. 읽기는 성공한 값이라 0명 그대로 적는다.
  const percent = pending.chapterUsers < 1 ? '' : ` (${((pending.pendingUsers / pending.chapterUsers) * 100).toFixed(1)}%)`
  const oldest = pending.oldestPendingDays === null ? '없음' :`${fmt(pending.oldestPendingDays)}일째`
  return `대기 보상 유저 비율: ${fmt(pending.pendingUsers)}명 / 챕터가 있는 유저 ${fmt(pending.chapterUsers)}명${percent}, 대기 중인 보상 ${fmt(pending.pendingRows)}건, 가장 오래된 대기 ${oldest}`
}

/** 두 항목을 모두 못 읽었는지. 그러면 글을 올리지 않는다. */
export function isAllUnread(signals: ChapterDailySignals): boolean {
  return !signals.rises && !signals.pending
}

/** `#jam-alert`에 올릴 글. 임계는 적지 않는다. 개인 값 없이 개수와 합만 싣는다. */
export function formatChapterDailySignals(signals: ChapterDailySignals): string {
  return [`챕터 운영 신호 · 어제 요약 (${signals.day})`, risesLine(signals.rises), pendingLine(signals.pending)].join('\n')
}
