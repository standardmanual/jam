import { COMPLETION_BADGE_TYPES, computeBookCompletion, isBookCompleted } from '@/lib/itembook/completion-basis'
import { buildFilledByBook } from '@/lib/itembook/filled-by-book'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { BadgeRow, UserActivityBadgeRow, ItemBookRow, BadgeRarity } from '@/types/database'
import BadgesClient, { ItemBookProgress, CheckinBadgeItem } from './BadgesClient'
import { buildBadgeSlots, isSlottableCell, type BadgeSlotCandidate, type BadgeSlotRecord } from '@/lib/itembook/tier-badge-slots'
import { buildActivityBadgeList, queryEarnedActivityBadges } from '@/lib/badges/activityBadgeList'
import { IN_CHUNK_SIZE } from '@/lib/notifications/batch/shared'
import { singleQueryParam, type SearchParamValue } from '@/lib/searchParams'

/**
 * 20260824_021: 알림함 착지용 쿼리 파라미터.
 * - `?tab=activity|checkin|collection` — 소식 #1·#4의 착지 탭 (구 값 `poi`도 계속 받는다 — 20260826_004)
 *
 * 탭 상태는 쿼리(`?tab=checkin|collection`, 기본 `activity`는 쿼리 없음)가 정본이며,
 * 구 해시 주소(`#collection`·`#checkin`·`#poi`)도 클라이언트 마운트 시 쿼리로 정규화한다 (티켓 20261125_1136).
 *
 * ⚠️ `tab`의 타입을 `string`으로 좁히지 말 것 — `?tab=a&tab=b`처럼 같은 키가 두 번 오면
 * Next가 배열을 넘긴다. 지금은 `BadgesClient`의 `normalizeTab`이 배열을 우연히 걸러
 * 200이 나오지만, 그건 선언이 사실과 어긋난 채 버티는 것뿐이다 — 여기서 정규화해
 * 「값 없음」(= 기본 탭)으로 못 박는다 (티켓 20260906_1312).
 */
/** 컬렉션 카드 등급 칩의 나열 순서(낮은 등급부터) */
const RARITY_ASC: BadgeRarity[] = ['common', 'rare', 'epic', 'mystic']

interface Props {
  searchParams: Promise<{ tab?: SearchParamValue }>
}

export default async function BadgesPage({ searchParams }: Props) {
  const tab = singleQueryParam((await searchParams).tab)

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const [
    { data: earnedBadges, error: earnedBadgesError },
    { data: inventoryData, error: inventoryError },
    { data: checkinEarns, error: checkinEarnsError },
    { data: poiCategories, error: poiCategoriesError },
  ] = await Promise.all([
    // 액티비티 배지 — 이 탭은 체크인 탭과 동일하게 획득분만 조회한다(티켓 20260901_0911).
    // 받지 않은 배지의 조건은 배지 상세에서 본다(배지 트리 화면은 티켓 20261018_1817에서 제거).
    queryEarnedActivityBadges(supabase, user.id),
    supabase
      .from('inventory')
      .select('id, inventory_items(id, badge_id, serial_number, serial_prefix, expires_at, dropped_at, locked, slotted_in, destroyed_at, badge:badges(id, name, image_url, rarity, deleted_at))')
      .eq('user_id', user.id)
      .maybeSingle(),
    // 체크인 배지 — 반복 획득이 가능해 이력이 여러 행일 수 있음. 화면에는
    // 획득한 것만 노출하므로, 여기서 이 유저가 실제로 획득한 배지 id만 먼저 뽑는다.
    // (전체 checkin 타입 배지는 1,800개가 넘어 select('*')로 통째로 가져오면
    // PostgREST 기본 max-rows(1,000행) 제한에 걸려 뒤쪽 배지가 통째로 잘려나간다 —
    // 오늘 matcher.ts / api/drops에서 같은 원인으로 겪은 문제와 동일. 애초에
    // "획득한 것만" 보여주면 되므로 전체 조회 자체를 하지 않는 방식으로 근본 해결.)
    supabase.from('user_checkin_badge_earns').select('badge_id, earned_at').eq('user_id', user.id),
    // poi_categories는 RLS가 service role 전용이라 일반 유저 클라이언트로는 못 읽는다
    createServiceClient().from('poi_categories').select('slug, label'),
  ])

  // 20260901_1848: 조회 실패가 "빈 목록"으로 위장되지 않도록 서버 로그로 가시화한다
  // (화면 동작은 기존과 동일하게 ?? [] 폴백 유지 — UX는 이번 티켓 범위 밖).
  if (earnedBadgesError) console.error('[badges/page] user_activity_badges 조회 실패', earnedBadgesError)
  if (inventoryError) console.error('[badges/page] inventory 조회 실패', inventoryError)
  if (checkinEarnsError) console.error('[badges/page] user_checkin_badge_earns 조회 실패', checkinEarnsError)
  if (poiCategoriesError) console.error('[badges/page] poi_categories 조회 실패', poiCategoriesError)

  // 소프트 삭제된 배지(badges.deleted_at)는 서비스 화면에서 숨긴다 — 발급 이력 자체는 DB에 남지만
  // 마이페이지·인벤토리에는 노출하지 않는다.
  // earn_history는 생성 타입상 Json, 손으로 쓴 Row 타입상 BadgeEarnHistoryEntry[]라 직접 캐스팅이
  // 성립하지 않는다(마이그레이션 130) — 기존과 같은 무검증 캐스팅이므로 unknown을 한 번 거친다.
  // 20260906_2023: user_activity_badges는 원래 "타입 무관 소유권 통합 테이블"이지만,
  // 상위 쓰기 경로(admin/simulate 등)가 타입 분기를 놓치면 checkin 타입 배지가 여기 섞여
  // 들어올 수 있다. 화면 쪽 마지막 방어선으로 activity 타입만 노출한다.
  // 레벨형은 «같은 배지가 레벨이 오르는 것»이라 계열당 최고 레벨 한 장만 보인다(티켓 20261108_1622).
  // 조회·필터·접기는 `lib/badges/activityBadgeList`가 한 곳에서 맡는다 — 그림 미리 받기 API와 같은 규칙(티켓 20261115_1344).
  const badges: Array<{ badge: BadgeRow; earned: UserActivityBadgeRow }> = buildActivityBadgeList(earnedBadges)

  type RawInventoryItem = {
    id: string
    badge_id: string
    serial_number: number
    serial_prefix: string | null
    /** 잠긴 개체인가(마이그레이션 231) — 컬렉션 발견 판정에서 뺀다 */
    locked?: boolean
    /** 컬렉션 칸에 꽂힌 개체면 그 칸의 값이 있다 — «넣을 수 있는 배지» 판정에서 뺀다 */
    slotted_in: string | null
    /** 파괴된 개체(조합 소모·미픽업 만료)는 넣을 수 없다 */
    destroyed_at: string | null
    expires_at: string | null
    dropped_at: string | null
    badge: { id: string; name: string; image_url: string | null; rarity: BadgeRarity; deleted_at: string | null }
  }
  type RawInventory = { id: string; inventory_items: RawInventoryItem[] }

  const inventory = inventoryData as RawInventory | null
  // 아이템배지 탭: 드랍(양도)한 건 제외하고, 아이템북 슬롯에 넣었든 안 넣었든 소유 중인 건 전부 표시
  // (단, 소프트 삭제된 배지는 제외)
  // 잠긴 개체는 어떤 아이템 배지인지(→ 어느 컬렉션인지) 드러나므로 뺀다 — 열면 센다(운영 로직 7.3절, 티켓 20261018_0054 2회).
  const rawItems: RawInventoryItem[] = (inventory?.inventory_items ?? []).filter(
    (item) => item.dropped_at === null && item.locked !== true && item.badge && !item.badge.deleted_at
  )

  // 보유한 아이템 배지에 연결된 아이템북만 표시
  const ownedBadgeIds = [...new Set(rawItems.map((i) => i.badge_id))]

  let books: ItemBookRow[] = []
  let itemBookProgress: ItemBookProgress[] = []

  if (ownedBadgeIds.length > 0) {
    const { data: ownedBadgesWithBook, error: ownedBadgesWithBookError } = await supabase
      .from('badges')
      .select('id, item_book_id')
      .in('id', ownedBadgeIds)
      .eq('type', 'item')
      .not('item_book_id', 'is', null)
      .is('deleted_at', null)
    if (ownedBadgesWithBookError) console.error('[badges/page] 보유 아이템배지→아이템북 매핑 조회 실패', ownedBadgesWithBookError)

    const bookIds = [...new Set(((ownedBadgesWithBook ?? []) as { id: string; item_book_id: string }[]).map((b) => b.item_book_id))]

    if (bookIds.length > 0) {
      // 공개 여부로 거르지 않는다 — bookIds는 «내가 연 개체를 가진 컬렉션»만 모은 것이라 꺼진 컬렉션도
      // «공개됨 ∪ 내가 개체를 가진(발급 기록이 있는)» 집합에 든다. 가진 것이 없는 꺼진 컬렉션은 bookIds에 없어
      // 나오지 않는다(판정은 visibility.ts, 티켓 20261106_1230). 걸러진 id로만 아래 조회를 한다(`/api/itembooks`와 같은 방식).
      const { data: booksRaw, error: booksError } = await supabase.from('item_books').select('*').in('id', bookIds)
      if (booksError) console.error('[badges/page] item_books 조회 실패', booksError)
      books = (booksRaw ?? []) as ItemBookRow[]
    }

    if (books.length > 0) {
      const launchedBookIds = books.map((b) => b.id)
      const [
        { data: bookBadgesRaw, error: bookBadgesError },
        { data: slotsRaw, error: slotsError },
        { data: completionsRaw, error: completionsError },
      ] = await Promise.all([
        supabase.from('badges').select('id, item_book_id, type, drop_excluded, name, rarity, deleted_at, created_at').in('item_book_id', launchedBookIds).in('type', [...COMPLETION_BADGE_TYPES]).is('deleted_at', null).order('created_at', { ascending: true }),
        supabase.from('user_item_book_slots').select('id, item_book_id, badge_id, slotted_at, inventory_item_id').eq('user_id', user.id).in('item_book_id', launchedBookIds),
        supabase.from('user_item_book_completions').select('item_book_id').eq('user_id', user.id).in('item_book_id', launchedBookIds),
      ])
      if (bookBadgesError) console.error('[badges/page] 아이템북 소속 배지 조회 실패', bookBadgesError)
      if (slotsError) console.error('[badges/page] user_item_book_slots 조회 실패', slotsError)
      if (completionsError) console.error('[badges/page] user_item_book_completions 조회 실패', completionsError)

      const bookBadges = (bookBadgesRaw ?? []) as { id: string; item_book_id: string; type: string; drop_excluded: boolean | null; name: string; rarity: BadgeRarity; deleted_at: string | null; created_at: string }[]
      // 컬렉션 카드의 등급 칩: 내가 슬롯에 장착한 배지의 등급(중복 없이, 낮은 등급부터). 컬렉션이 4등급이라 첫 배지 하나로는 대표할 수 없다(티켓 20261117_1856)
      const rarityByBadge = new Map(bookBadges.map((b) => [b.id, b.rarity]))
      const equippedRaritiesByBook = new Map<string, Set<BadgeRarity>>()
      for (const slot of (slotsRaw ?? []) as { item_book_id: string; badge_id: string }[]) {
        const rarity = rarityByBadge.get(slot.badge_id)
        if (!rarity) continue
        const set = equippedRaritiesByBook.get(slot.item_book_id)
        if (set) set.add(rarity)
        else equippedRaritiesByBook.set(slot.item_book_id, new Set([rarity]))
      }
      // 분모·분자 — 완성 판정 단일 모듈(티켓 20261016_2340 2회-나). 분자는 컬렉션별 집합으로 센다.
      const checkinBadgesByBook = new Map<string, string[]>()
      for (const b of bookBadges) {
        if (b.type !== 'checkin' || !b.item_book_id) continue
        const list = checkinBadgesByBook.get(b.item_book_id)
        if (list) list.push(b.id)
        else checkinBadgesByBook.set(b.item_book_id, [b.id])
      }
      const filledByBook = buildFilledByBook({
        slots: (slotsRaw ?? []) as { item_book_id: string; badge_id: string }[],
        checkinBadgesByBook,
        earnedCheckinBadgeIds: new Set(((checkinEarns ?? []) as { badge_id: string }[]).map((e) => e.badge_id)),
      })
      const completionByBook = computeBookCompletion(bookBadges, new Set<string>(), {
        filledByBook,
        tierModeBookIds: new Set(books.filter((b) => (b as { tier_mode?: boolean | null }).tier_mode).map((b) => b.id)),
      })
      const completedSet = new Set(((completionsRaw ?? []) as { item_book_id: string }[]).map((c) => c.item_book_id))

      // 컬렉션에 넣을 수 있는 배지가 있는가 — 컬렉션 상세의 «넣을 수 있는 칸»과 같은 판정이다(`isSlottableCell`, 티켓 20261129_1058).
      // 후보: 잠기지 않고 버리지 않았고 파괴되지 않았으며 어느 칸에도 꽂히지 않은 내 개체(`rawItems`가 앞의 셋을 이미 걸렀다).
      const candidatesByBadge = new Map<string, BadgeSlotCandidate[]>()
      for (const item of rawItems) {
        if (item.slotted_in || item.destroyed_at) continue
        const candidate: BadgeSlotCandidate = { id: item.id, serial_number: item.serial_number, serial_prefix: item.serial_prefix, expires_at: item.expires_at }
        const list = candidatesByBadge.get(item.badge_id)
        if (list) list.push(candidate)
        else candidatesByBadge.set(item.badge_id, [candidate])
      }
      const slotByBadgeOfBook = new Map<string, Map<string, BadgeSlotRecord>>()
      for (const s of (slotsRaw ?? []) as { id: string; item_book_id: string; badge_id: string; slotted_at: string; inventory_item_id: string }[]) {
        const map = slotByBadgeOfBook.get(s.item_book_id) ?? new Map<string, BadgeSlotRecord>()
        map.set(s.badge_id, { id: s.id, slotted_at: s.slotted_at, inventory_item_id: s.inventory_item_id })
        slotByBadgeOfBook.set(s.item_book_id, map)
      }
      const slottableBookIds = new Set(
        books
          .filter((book) =>
            buildBadgeSlots({
              // 상세와 같이 아이템 배지만 칸이 된다(체크인 배지는 직접 넣지 않는다). 이미지는 판정에 쓰지 않아 비운다.
              badges: bookBadges.filter((b) => b.item_book_id === book.id && b.type === 'item').map((b) => ({ id: b.id, name: b.name, image_url: null, rarity: b.rarity })),
              candidatesByBadge,
              slotByBadge: slotByBadgeOfBook.get(book.id) ?? new Map(),
              tierMode: Boolean((book as { tier_mode?: boolean | null }).tier_mode),
              completion: completionByBook.get(book.id),
            }).some(isSlottableCell)
          )
          .map((book) => book.id)
      )

      itemBookProgress = books.map((book) => {
        const completion = completionByBook.get(book.id)
        const total = completion?.total ?? 0
        const owned = completion?.filled ?? 0
        const completed = isBookCompleted(completedSet, book.id, completion)
        return { bookId: book.id, owned, total, completed, rarities: RARITY_ASC.filter((r) => equippedRaritiesByBook.get(book.id)?.has(r)), hasSlottable: slottableBookIds.has(book.id) }
      })
    }
  }

  // ─── 체크인 배지 — 화면엔 획득한 것만 노출하므로, 이 유저가 실제로
  // 획득한 배지 id만으로 badges/poi를 조회한다(전체 checkin 타입 배지를 select('*')로
  // 통째로 가져오지 않음 — 위 쿼리 주석 참고).
  const checkinEarnRows = (checkinEarns ?? []) as { badge_id: string; earned_at: string }[]

  // 배지별 획득 이력 집계 — 반복 획득 지원(개수 + 가장 최근 획득일)
  const checkinEarnAgg = new Map<string, { count: number; latestEarnedAt: string }>()
  for (const row of checkinEarnRows) {
    const prev = checkinEarnAgg.get(row.badge_id)
    if (!prev) {
      checkinEarnAgg.set(row.badge_id, { count: 1, latestEarnedAt: row.earned_at })
    } else {
      prev.count += 1
      if (row.earned_at > prev.latestEarnedAt) prev.latestEarnedAt = row.earned_at
    }
  }

  const earnedCheckinBadgeIds = Array.from(checkinEarnAgg.keys())

  let checkinBadges: CheckinBadgeItem[] = []
  if (earnedCheckinBadgeIds.length > 0) {
    // 20260825_035: earnedCheckinBadgeIds는 이 유저가 실제 획득한 체크인(구 POI) 배지 수만큼
    // 늘어난다. 체크인 배지 카탈로그가 1,800건이 넘어, 아주 오래·많이 활동한 유저는 이
    // 배열이 IN_CHUNK_SIZE(200)를 넘을 수 있다 — 그대로 .in()에 실으면 (1) PostgREST 기본
    // 응답 상한(1,000행) 절단, (2) .in() URL 길이 상한 두 가지 위험이 동시에 있다. 청크
    // 단위로 나눠 조회하면 청크당 응답이 최대 chunk 크기(200행)로 고정돼 둘 다 해소된다.
    const idChunks: string[][] = []
    for (let i = 0; i < earnedCheckinBadgeIds.length; i += IN_CHUNK_SIZE) {
      idChunks.push(earnedCheckinBadgeIds.slice(i, i + IN_CHUNK_SIZE))
    }

    const [earnedCheckinBadgeRowChunks, linkedPoiChunks] = await Promise.all([
      Promise.all(
        idChunks.map((chunk) =>
          supabase.from('badges').select('*').in('id', chunk).eq('type', 'checkin').is('deleted_at', null)
        )
      ),
      Promise.all(
        idChunks.map((chunk) =>
          supabase.from('poi').select('linked_badge_id, category').in('linked_badge_id', chunk)
        )
      ),
    ])
    earnedCheckinBadgeRowChunks.forEach((r, i) => {
      if (r.error) console.error(`[badges/page] 체크인 배지 청크(${i}) 조회 실패`, r.error)
    })
    linkedPoiChunks.forEach((r, i) => {
      if (r.error) console.error(`[badges/page] 체크인 배지 연결 POI 청크(${i}) 조회 실패`, r.error)
    })
    const earnedCheckinBadgeRows = earnedCheckinBadgeRowChunks.flatMap((r) => r.data ?? [])
    const linkedPois = linkedPoiChunks.flatMap((r) => r.data ?? [])

    // 카테고리(산/대중교통 등)별로 그룹핑하기 위해 연결된 POI의 category를 조회.
    // 배지 1개에 POI 여러 개가 연결될 수 있어 첫 번째 값만 대표로 사용한다
    // (같은 배지에 연결된 POI들은 보통 같은 카테고리).
    const poiCategoryByBadge = new Map<string, string>()
    for (const row of (linkedPois ?? []) as { linked_badge_id: string; category: string }[]) {
      if (!poiCategoryByBadge.has(row.linked_badge_id)) {
        poiCategoryByBadge.set(row.linked_badge_id, row.category)
      }
    }

    const categoryLabelBySlug = new Map(
      ((poiCategories ?? []) as { slug: string; label: string }[]).map((c) => [c.slug, c.label])
    )

    // 배지 자체에 카테고리가 지정돼 있으면(badges.category) 그 값을 우선 쓰고, 없으면
    // 연결된 지점의 poi.category로 폴백한다(티켓 20260830_1522 — 이전에는 badges.category가
    // 이 화면에서 전혀 읽히지 않아 어드민에서 카테고리를 바꿔도 그룹핑에 반영되지 않았다).
    checkinBadges = ((earnedCheckinBadgeRows ?? []) as BadgeRow[]).map((badge) => {
      const category = badge.category ?? poiCategoryByBadge.get(badge.id) ?? 'other'
      const earn = checkinEarnAgg.get(badge.id)!
      return {
        badge,
        category,
        categoryLabel: categoryLabelBySlug.get(category) ?? category,
        earnCount: earn.count,
        latestEarnedAt: earn.latestEarnedAt,
      }
    })
  }

  return (
    <BadgesClient
      badges={badges}
      itemBooks={books}
      itemBookProgress={itemBookProgress}
      checkinBadges={checkinBadges}
      initialTab={tab}
    />
  )
}
