/**
 * 홈 순서 뒤 «같은 바탕색 이웃 피하기» (티켓 20261201_1119).
 * 실행: cd jam-web && npx vitest run src/lib/today/__tests__/spreadSameBackground.test.ts
 */
import { describe, it, expect } from 'vitest'
import { sortHomeCards, spreadSameBackground } from '../cardSelection'

type C = { id: string; bg: string | null }
const mk = (...bgs: Array<string | null>): C[] => bgs.map((bg, i) => ({ id: `c${i}`, bg }))
const key = (c: C) => c.bg
const bgs = (cards: C[]) => cards.map((c) => c.bg)
const hasAdjacent = (cards: C[]) => cards.some((c, i) => i > 0 && c.bg !== null && c.bg === cards[i - 1].bg)

function permutations<T>(list: T[]): T[][] {
  if (list.length <= 1) return [list]
  return list.flatMap((item, i) => permutations([...list.slice(0, i), ...list.slice(i + 1)]).map((rest) => [item, ...rest]))
}

describe('spreadSameBackground', () => {
  it('꼬리 보정은 끝 카드를 가장 가까운 앞쪽 틈으로 옮겨 맨 앞(새 카드 묶음) 순서를 건드리지 않는다', () => {
    const input = mk('sky', 'yellow', 'sky', 'pink', 'pink')
    const out = spreadSameBackground(input, key)
    expect(out.map((c) => c.id)).toEqual(['c0', 'c1', 'c4', 'c2', 'c3'])
    expect(hasAdjacent(out)).toBe(false)
  })

  it('같은 색이 이어지면 뒤의 다른 색 카드를 당겨 온다', () => {
    expect(bgs(spreadSameBackground(mk('pink', 'pink', 'yellow'), key))).toEqual(['pink', 'yellow', 'pink'])
  })

  it('이미 이웃 색이 모두 다르면 순서가 그대로다', () => {
    const input = mk('pink', 'yellow', 'pink', 'sky')
    expect(spreadSameBackground(input, key)).toEqual(input)
  })

  it('입력 배열을 바꾸지 않고 같은 입력은 같은 결과다', () => {
    const input = mk('pink', 'pink', 'yellow', 'yellow', 'sky')
    const snapshot = [...input]
    const a = spreadSameBackground(input, key)
    expect(input).toEqual(snapshot)
    expect(spreadSameBackground(input, key)).toEqual(a)
  })

  it('피할 수 없으면 오류 없이 배열을 돌려준다', () => {
    expect(bgs(spreadSameBackground(mk('pink', 'pink', 'pink'), key))).toEqual(['pink', 'pink', 'pink'])
    expect(spreadSameBackground([], key)).toEqual([])
  })

  it('«색 없음» 카드끼리는 연속으로 보지 않아 순서를 바꾸지 않는다', () => {
    const input = mk(null, null, 'pink')
    expect(spreadSameBackground(input, key)).toEqual(input)
  })

  it('프로덕션 노출 5장(분홍 2·노랑 2·하늘 1)은 어떤 순서로 와도 이웃 바탕이 다르다', () => {
    for (const perm of permutations(mk('pink', 'pink', 'yellow', 'yellow', 'sky'))) {
      expect(hasAdjacent(spreadSameBackground(perm, key))).toBe(false)
    }
  })

  it('여러 시드로 홈 정렬을 거친 5장도 이웃 바탕이 다르다(새 카드 묶음 포함)', () => {
    const now = new Date('2026-12-01T03:00:00Z')
    const old = '2026-11-01T00:00:00Z'
    const base = [
      { id: 'a', sort_order: 0, starts_at: old, bg: 'pink' },
      { id: 'b', sort_order: 0, starts_at: old, bg: 'pink' },
      { id: 'c', sort_order: 0, starts_at: old, bg: 'yellow' },
      { id: 'd', sort_order: 0, starts_at: old, bg: 'yellow' },
      { id: 'e', sort_order: 0, starts_at: '2026-12-01T01:00:00Z', bg: 'sky' },
    ]
    for (let s = 0; s < 200; s++) {
      const sorted = sortHomeCards(base, { seed: `user${s}:2026-12-01`, now })
      const out = spreadSameBackground(sorted, (c) => c.bg)
      expect(out.some((c, i) => i > 0 && c.bg === out[i - 1].bg)).toBe(false)
    }
  })

  it('최소 이동: 가장 가까운 다른 색 카드만 당겨 온다', () => {
    expect(bgs(spreadSameBackground(mk('pink', 'pink', 'yellow', 'pink', 'sky'), key))).toEqual(['pink', 'yellow', 'pink', 'sky', 'pink'])
  })
})
