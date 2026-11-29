/**
 * 어드민 유저 상세의 «챕터» 구역이 읽는 값 (티켓 20261019_1318 2회, 운영 로직 12.5절)
 *
 * 한 유저의 지금 챕터와 이번 챕터에서 모은 잼(`user_chapters.chapter_jam`), 지금 챕터의 필요 잼(`chapter_definitions.required_jam`), 오른 기록(`chapter_ups`)을 service 클라이언트로 읽는다.
 * `user_chapters`·`chapter_ups`는 본인 행만 읽는 정책이라 서버가 service 클라이언트로 읽는다. 필요 잼과 마지막 챕터 판정은 `computeChapterProgress`(`lib/chapter/progress.ts`)가 한다.
 * 옛 점수 열은 읽지 않는다 — 갱신되지 않는 옛 값이다(마이그레이션 305). 점수 기록(`chapter_score_events`) 읽기도 걷었다(티켓 20261028_1742 2회).
 *
 * ## 진행 숫자는 어드민에게만 보인다
 * 운영 로직 12.3절은 타인 프로필에 진행 숫자를 보이지 않는다. 어드민은 운영자라 숫자를 본다 — 이 값은 어드민 화면에서만 쓴다(티켓 20261129_0930).
 *
 * ## 읽지 못함과 기록 없음을 구분한다 (보조 읽기 관례)
 * 구역마다 `{ ok: true, value }` 또는 `{ ok: false }`다. 읽지 못한 구역은 `logQueryError`로 로그를 남기고 `{ ok: false }`로 돌려준다 — 화면이 «기록 없음»과 다르게 그린다.
 * 한 구역의 실패가 다른 구역을 막지 않고 유저 상세 화면 전체를 오류로 만들지 않는다. 던지지 않는다.
 *
 * ## 챕터는 숫자로만 표기한다
 * 챕터 이름은 두지 않는다(2026-10-21 결정, 티켓 20261021_1539). 이름 표를 읽지 않고, 값에도 이름이 없다.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { logQueryError } from '@/lib/admin/queryError'
import { computeChapterProgress, type ChapterDefinitionRow } from '@/lib/chapter/progress'

export type ViewSection<T> = { ok: true; value: T } | { ok: false }

interface UserChapterCurrent {
  /** 지금 챕터. 챕터가 없는 유저(퀘스트 전, 행이 없거나 NULL)는 null */
  chapterNo: number | null
  /** 이번 챕터에서 모은 잼. 챕터가 없는 유저는 null */
  chapterJam: number | null
  /** 지금 챕터를 마치는 데 필요한 잼. 마지막 챕터와 챕터가 없는 유저는 null */
  requiredJam: number | null
  /** 더 오를 수 없는 마지막 챕터인가. 챕터가 없는 유저는 false */
  isLastChapter: boolean
}

interface UserChapterUp {
  chapterNo: number
  /** 오른 시각(ISO) */
  reachedAt: string
}

export interface UserChapterView {
  current: ViewSection<UserChapterCurrent>
  ups: ViewSection<UserChapterUp[]>
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

type QueryResult<T> = { data: T | null; error: { message: string } | null; count?: number | null }

/** 한 조회를 감싼다. 던지거나 오류가 있으면 로그를 남기고 null이다 */
async function guarded<T>(label: string, run: () => PromiseLike<QueryResult<T>>): Promise<QueryResult<T> | null> {
  try {
    const result = await run()
    if (result.error) {
      logQueryError(result.error, label)
      return null
    }
    return result
  } catch (e) {
    logQueryError({ message: e instanceof Error ? e.message : String(e) }, label)
    return null
  }
}

/** 정의 행을 해석한다. 하나라도 계약 밖이면 null */
function parseDefinitions(rows: Array<{ chapter_no: unknown; required_jam: unknown }>): ChapterDefinitionRow[] | null {
  const value: ChapterDefinitionRow[] = []
  for (const row of rows) {
    if (!isCount(row.chapter_no) || !(row.required_jam === null || isCount(row.required_jam))) return null
    value.push({ chapterNo: row.chapter_no, requiredJam: row.required_jam })
  }
  return value
}

/** 유저 한 명의 챕터 구역 값을 읽는다 */
export async function loadUserChapterView(supabase: SupabaseClient, userId: string): Promise<UserChapterView> {
  const [chapterRead, definitionsRead, upsRead] = await Promise.all([
    guarded<{ chapter_no: unknown; chapter_jam: unknown } | null>('users/detail/chapter', () =>
      supabase.from('user_chapters').select('chapter_no, chapter_jam').eq('user_id', userId).maybeSingle()
    ),
    guarded<Array<{ chapter_no: unknown; required_jam: unknown }>>('users/detail/chapter-definitions', () =>
      supabase.from('chapter_definitions').select('chapter_no, required_jam').order('chapter_no', { ascending: true })
    ),
    guarded<Array<{ chapter_no: unknown; reached_at: unknown }>>('users/detail/chapter-ups', () =>
      supabase
        .from('chapter_ups')
        .select('chapter_no, reached_at')
        .eq('user_id', userId)
        .order('reached_at', { ascending: true })
        .order('chapter_no', { ascending: true })
    ),
  ])

  let current: ViewSection<UserChapterCurrent> = { ok: false }
  if (chapterRead !== null) {
    const row = chapterRead.data
    const noChapter: UserChapterCurrent = { chapterNo: null, chapterJam: null, requiredJam: null, isLastChapter: false }
    if (row === null || row === undefined) {
      current = { ok: true, value: noChapter }
    } else if (row.chapter_no === null && isCount(row.chapter_jam)) {
      current = { ok: true, value: noChapter }
    } else if (isCount(row.chapter_no) && isCount(row.chapter_jam)) {
      // 챕터가 있을 때만 정의 표가 필요하다. 읽지 못했거나 지금 챕터가 정의에 없으면(계약 밖) 읽지 못함이다
      const definitions = definitionsRead === null ? null : parseDefinitions(definitionsRead.data ?? [])
      const progress = definitions === null ? null : computeChapterProgress(row.chapter_jam, row.chapter_no, definitions)
      if (progress !== null) {
        current = {
          ok: true,
          value: { chapterNo: row.chapter_no, chapterJam: row.chapter_jam, requiredJam: progress.requiredJam, isLastChapter: progress.isLastChapter },
        }
      } else if (definitionsRead !== null) {
        logQueryError({ message: '지금 챕터가 chapter_definitions에 없거나 해석할 수 없는 행' }, 'users/detail/chapter-definitions')
      }
    } else {
      logQueryError({ message: '해석할 수 없는 user_chapters 행' }, 'users/detail/chapter')
    }
  }

  let ups: ViewSection<UserChapterUp[]> = { ok: false }
  if (upsRead !== null) {
    const value: UserChapterUp[] = []
    let valid = true
    for (const row of upsRead.data ?? []) {
      if (!isCount(row.chapter_no) || typeof row.reached_at !== 'string') {
        valid = false
        break
      }
      value.push({ chapterNo: row.chapter_no, reachedAt: row.reached_at })
    }
    if (valid) ups = { ok: true, value }
    else logQueryError({ message: '해석할 수 없는 chapter_ups 행' }, 'users/detail/chapter-ups')
  }

  return { current, ups }
}
