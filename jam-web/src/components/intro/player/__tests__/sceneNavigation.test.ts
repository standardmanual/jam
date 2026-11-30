/**
 * /intro 마디 이동 판정 (티켓 20261130_1518)
 * 실행: cd jam-web && npx vitest run src/components/intro/player/__tests__/sceneNavigation.test.ts
 */
import { describe, expect, it } from 'vitest'
import { LOCK_MS } from '../../introConfig'
import { classifyPointer, isLocked, judgeKey, judgeWheel, nextLockUntil, resolveTarget } from '../sceneNavigation'

describe('classifyPointer', () => {
  it('거의 안 움직이고 짧게 떼면 탭이다', () => {
    expect(classifyPointer({ dx: 2, dy: -3, dtMs: 120 })).toBe('tap')
  })
  it('오래 누른 채 제자리면 탭이 아니다', () => {
    expect(classifyPointer({ dx: 0, dy: 0, dtMs: 900 })).toBe('none')
  })
  it('40px 미만이고 느리면 넘기지 않는다', () => {
    expect(classifyPointer({ dx: 0, dy: -39, dtMs: 400 })).toBe('none')
  })
  it('40px 이상 위로 쓸면 다음이다', () => {
    expect(classifyPointer({ dx: 0, dy: -40, dtMs: 400 })).toBe('next')
  })
  it('40px 이상 아래로 쓸면 이전이다', () => {
    expect(classifyPointer({ dx: 3, dy: 60, dtMs: 300 })).toBe('prev')
  })
  it('40px 미만이어도 빠르게 튕기면 넘긴다', () => {
    expect(classifyPointer({ dx: 0, dy: -30, dtMs: 40 })).toBe('next')
  })
  it('너무 짧은 튕김(16px 미만)은 넘기지 않는다', () => {
    expect(classifyPointer({ dx: 0, dy: -12, dtMs: 10 })).toBe('none')
  })
  it('가로로 더 많이 움직이면 넘기지 않는다', () => {
    expect(classifyPointer({ dx: 120, dy: -50, dtMs: 200 })).toBe('none')
  })
})

describe('judgeWheel·judgeKey', () => {
  it('휠 아래는 다음, 위는 이전, 아주 작은 값은 무시한다', () => {
    expect(judgeWheel(80)).toBe('next')
    expect(judgeWheel(-80)).toBe('prev')
    expect(judgeWheel(2)).toBe('none')
  })
  it('아래 방향키는 다음, 위는 이전, 스페이스는 일시정지 전환이다', () => {
    expect(judgeKey('ArrowDown')).toBe('next')
    expect(judgeKey('ArrowUp')).toBe('prev')
    expect(judgeKey(' ')).toBe('toggle')
    expect(judgeKey('a')).toBeNull()
  })
})

describe('입력 잠금', () => {
  it('전환 직후 0.5초 안의 입력은 잠겨 있고 그 뒤에는 풀린다', () => {
    const lockedUntil = nextLockUntil(1000)
    expect(lockedUntil).toBe(1000 + LOCK_MS)
    expect(isLocked(1000 + LOCK_MS - 1, lockedUntil)).toBe(true)
    expect(isLocked(1000 + LOCK_MS, lockedUntil)).toBe(false)
  })
})

describe('resolveTarget', () => {
  it('가운데에서는 앞뒤로 한 칸 움직인다', () => {
    expect(resolveTarget(1, 3, 'next')).toBe(2)
    expect(resolveTarget(1, 3, 'prev')).toBe(0)
  })
  it('첫 마디에서 이전은 반응이 없다', () => {
    expect(resolveTarget(0, 2, 'prev')).toBeNull()
  })
  it('마지막 마디에서 다음은 처음으로 간다', () => {
    expect(resolveTarget(1, 2, 'next')).toBe(0)
  })
  it('none이나 빈 목록은 이동하지 않는다', () => {
    expect(resolveTarget(0, 2, 'none')).toBeNull()
    expect(resolveTarget(0, 0, 'next')).toBeNull()
  })
})
