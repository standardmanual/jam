/**
 * 배지 목록 페이지 — 임베드 `badge`가 null인 행은 빠지고 화면 데이터가 만들어진다 (티켓 20261006_1530)
 *
 * 마이그레이션 216 정책이 공개 전 배지를 0행으로 돌려주면 `user_activity_badges(*, badge:badges(*))`와
 * `inventory_items(…, badge:badges(…))` 임베드의 `badge`가 null로 온다. 페이지는 `r.badge &&`·
 * `item.badge &&`로 그 행을 거르므로, 거르지 않으면 `r.badge.deleted_at`에서 TypeError로 화면이 죽는다.
 * 화면(BadgesClient)은 모의 컴포넌트로 바꿔 **페이지가 넘기는 값**만 본다.
 *
 * 실행: cd jam-web && npx vitest run "src/app/(main)/badges/__tests__/page.test.tsx"
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { ReactElement } from 'react'

type Row = Record<string, unknown>

const state = vi.hoisted(() => ({
  tables: {} as Record<string, Row[]>,
  /** `in(column, ids)`에 실제 넘어온 id 목록 */
  inCalls: [] as { table: string; column: string; ids: unknown[] }[],
}))

/** 어떤 필터 체인이든 받는다. 끝(await·`.maybeSingle()`)에서 테이블 행을 돌려준다. */
function makeBuilder(table: string): unknown {
  const rows = state.tables[table] ?? []
  const builder: unknown = new Proxy(
    {},
    {
      get(_target, method) {
        if (typeof method !== 'string') return undefined
        if (method === 'then') {
          return (resolve: (value: { data: Row[]; error: null }) => unknown) => resolve({ data: rows, error: null })
        }
        return (...args: unknown[]) => {
          if (method === 'in') state.inCalls.push({ table, column: String(args[0]), ids: args[1] as unknown[] })
          if (method === 'maybeSingle') return Promise.resolve({ data: rows[0] ?? null, error: null })
          return builder
        }
      },
    }
  )
  return builder
}

vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({
    auth: { getUser: async () => ({ data: { user: { id: 'user-1' } }, error: null }) },
    from: (table: string) => makeBuilder(table),
  }),
  createServiceClient: () => ({ from: (table: string) => makeBuilder(table) }),
}))

vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  redirect: (to: string) => {
    throw new Error(`NEXT_REDIRECT:${to}`)
  },
}))

vi.mock('../BadgesClient', () => ({ default: () => null }))

import BadgesPage from '../page'

/** 개체 하나를 가진 인벤토리 — 배지 `badge-off`는 컬렉션 `book-off`(꺼진 컬렉션)에 속한다 */
function ownedOffBookState() {
  state.tables.inventory = [
    {
      id: 'inv-1',
      inventory_items: [
        {
          id: 'item-off',
          badge_id: 'badge-off',
          serial_number: 1,
          expires_at: null,
          dropped_at: null,
          locked: false,
          badge: { id: 'badge-off', name: '꺼진 컬렉션 배지', image_url: null, rarity: 'epic', deleted_at: null },
        },
      ],
    },
  ]
  state.tables.badges = [
    { id: 'badge-off', item_book_id: 'book-off', type: 'item', drop_excluded: false, name: '꺼진 컬렉션 배지', rarity: 'epic', deleted_at: null, created_at: '2026-10-01T00:00:00Z' },
  ]
  state.tables.item_books = [
    { id: 'book-off', name: '꺼진 컬렉션', image_url: null, is_active: false, valid_from: null, valid_until: null },
  ]
}

const OK_BADGE = { id: 'badge-ok', name: '살아있는 배지', type: 'activity', deleted_at: null }

async function renderProps() {
  const element = (await BadgesPage({ searchParams: Promise.resolve({}) })) as ReactElement<{
    badges: { badge: { id: string }; earned: { id: string } }[]
    itemBooks: unknown[]
    itemBookProgress: unknown[]
    checkinBadges: unknown[]
  }>
  return element.props
}

describe('배지 목록 페이지 — 임베드 badge가 null인 행', () => {
  beforeEach(() => {
    state.tables = {}
    state.inCalls = []
  })

  it('액티비티 탭: badge가 null인 획득 행은 빠지고 나머지는 남는다', async () => {
    state.tables.user_activity_badges = [
      { id: 'earn-hidden', badge_id: 'badge-hidden', badge: null },
      { id: 'earn-ok', badge_id: 'badge-ok', badge: OK_BADGE },
    ]

    const props = await renderProps()

    expect(props.badges.map((b) => b.earned.id)).toEqual(['earn-ok'])
    expect(props.badges[0].badge.id).toBe('badge-ok')
  })

  it('아이템배지 탭: badge가 null인 인벤토리 행은 빠져 컬렉션 조회에 id가 실리지 않는다', async () => {
    state.tables.inventory = [
      {
        id: 'inv-1',
        inventory_items: [
          { id: 'item-hidden', badge_id: 'badge-hidden', serial_number: 1, expires_at: null, dropped_at: null, badge: null },
          {
            id: 'item-ok',
            badge_id: 'badge-ok',
            serial_number: 2,
            expires_at: null,
            dropped_at: null,
            badge: { id: 'badge-ok', name: '살아있는 배지', image_url: null, rarity: 'common', deleted_at: null },
          },
        ],
      },
    ]

    const props = await renderProps()

    expect(state.inCalls.filter((c) => c.table === 'badges' && c.column === 'id')).toEqual([
      { table: 'badges', column: 'id', ids: ['badge-ok'] },
    ])
    expect(props.itemBooks).toEqual([])
    expect(props.itemBookProgress).toEqual([])
  })

  it('모든 행의 badge가 null이면 오류 없이 빈 목록으로 그려진다', async () => {
    state.tables.user_activity_badges = [{ id: 'earn-hidden', badge_id: 'badge-hidden', badge: null }]
    state.tables.inventory = [
      {
        id: 'inv-1',
        inventory_items: [
          { id: 'item-hidden', badge_id: 'badge-hidden', serial_number: 1, expires_at: null, dropped_at: null, badge: null },
        ],
      },
    ]

    const props = await renderProps()

    expect(props.badges).toEqual([])
    expect(props.itemBooks).toEqual([])
    expect(props.itemBookProgress).toEqual([])
    expect(state.inCalls.filter((c) => c.table === 'badges')).toHaveLength(0)
  })
})

describe('배지 목록 페이지 — 꺼진 컬렉션 (티켓 20261106_1230, T4)', () => {
  beforeEach(() => {
    state.tables = {}
    state.inCalls = []
  })

  it('내가 개체를 가진 꺼진 컬렉션이 진행도·완성 여부와 함께 컬렉션 탭 데이터에 들어간다', async () => {
    ownedOffBookState()
    state.tables.user_item_book_slots = [{ item_book_id: 'book-off', badge_id: 'badge-off' }]
    state.tables.user_item_book_completions = [{ item_book_id: 'book-off' }]

    const props = await renderProps()

    expect((props.itemBooks as { id: string }[]).map((b) => b.id)).toEqual(['book-off'])
    expect(props.itemBookProgress).toEqual([{ bookId: 'book-off', owned: 1, total: 1, completed: true, rarities: ['epic'], hasSlottable: false }])
  })

  it('컬렉션 카드 등급은 내가 장착한 배지의 등급이다: 중복 없이 낮은 등급부터, 장착하지 않은 등급은 없다(티켓 20261117_1856)', async () => {
    ownedOffBookState()
    state.tables.badges = [
      { id: 'b-c', item_book_id: 'book-off', type: 'item', drop_excluded: false, name: 'c', rarity: 'common', deleted_at: null, created_at: '2026-10-01T00:00:00Z' },
      { id: 'b-m', item_book_id: 'book-off', type: 'item', drop_excluded: false, name: 'm', rarity: 'mystic', deleted_at: null, created_at: '2026-10-01T00:00:01Z' },
      { id: 'b-r1', item_book_id: 'book-off', type: 'item', drop_excluded: false, name: 'r1', rarity: 'rare', deleted_at: null, created_at: '2026-10-01T00:00:02Z' },
      { id: 'b-r2', item_book_id: 'book-off', type: 'item', drop_excluded: false, name: 'r2', rarity: 'rare', deleted_at: null, created_at: '2026-10-01T00:00:03Z' },
      { id: 'b-e', item_book_id: 'book-off', type: 'item', drop_excluded: false, name: 'e', rarity: 'epic', deleted_at: null, created_at: '2026-10-01T00:00:04Z' },
    ]
    state.tables.user_item_book_slots = ['b-m', 'b-r1', 'b-r2', 'b-c'].map((badge_id) => ({ item_book_id: 'book-off', badge_id }))

    const props = await renderProps()

    expect((props.itemBookProgress as { rarities: string[] }[])[0].rarities).toEqual(['common', 'rare', 'mystic'])
  })

  describe('넣을 수 있는 배지가 있으면 카드에 레드 닷을 단다 — hasSlottable (티켓 20261129_1058)', () => {
    const hasSlottable = async () => ((await renderProps()).itemBookProgress as { hasSlottable: boolean }[])[0].hasSlottable
    const setItem = (extra: Record<string, unknown>) => {
      ownedOffBookState()
      const inv = state.tables.inventory[0] as { inventory_items: Record<string, unknown>[] }
      Object.assign(inv.inventory_items[0], extra)
    }

    it('가진 개체가 아직 어느 칸에도 없으면 true다', async () => {
      ownedOffBookState()
      expect(await hasSlottable()).toBe(true)
    })

    it('칸에 이미 넣었으면 false다', async () => {
      ownedOffBookState()
      state.tables.user_item_book_slots = [{ id: 's1', item_book_id: 'book-off', badge_id: 'badge-off', slotted_at: '2026-11-29T00:00:00Z', inventory_item_id: 'item-off' }]
      expect(await hasSlottable()).toBe(false)
    })

    it('개체가 다른 칸에 꽂혀 있으면(slotted_in) 후보가 아니라 false다', async () => {
      setItem({ slotted_in: 'book-other' })
      expect(await hasSlottable()).toBe(false)
    })

    it('파괴된 개체는 후보가 아니라 false다', async () => {
      setItem({ destroyed_at: '2026-11-28T00:00:00Z' })
      expect(await hasSlottable()).toBe(false)
    })
  })

  it('컬렉션 조회는 내가 가진 개체의 컬렉션 id로만 한다(가진 것이 없는 꺼진 컬렉션은 조회 대상이 아니다)', async () => {
    ownedOffBookState()

    await renderProps()

    expect(state.inCalls.filter((c) => c.table === 'item_books' && c.column === 'id')).toEqual([
      { table: 'item_books', column: 'id', ids: ['book-off'] },
    ])
  })

  it('가진 개체가 없으면 컬렉션 조회를 하지 않고 컬렉션 탭 데이터가 비어 있다', async () => {
    state.tables.inventory = [{ id: 'inv-1', inventory_items: [] }]
    state.tables.item_books = [
      { id: 'book-off', name: '꺼진 컬렉션', image_url: null, is_active: false, valid_from: null, valid_until: null },
    ]

    const props = await renderProps()

    expect(props.itemBooks).toEqual([])
    expect(props.itemBookProgress).toEqual([])
    expect(state.inCalls.filter((c) => c.table === 'item_books')).toHaveLength(0)
  })

  it('잠긴 개체만 가진 꺼진 컬렉션은 나오지 않는다', async () => {
    ownedOffBookState()
    const inv = state.tables.inventory[0] as { inventory_items: { locked: boolean }[] }
    inv.inventory_items[0].locked = true

    const props = await renderProps()

    expect(props.itemBooks).toEqual([])
    expect(state.inCalls.filter((c) => c.table === 'item_books')).toHaveLength(0)
  })
})
