import {
  FLICK_MIN_PX,
  FLICK_VELOCITY_PX_PER_MS,
  LOCK_MS,
  SWIPE_MIN_PX,
  TAP_MAX_MOVE_PX,
  TAP_MAX_MS,
  WHEEL_MIN_DELTA,
} from '../introConfig'

/** 마디 이동 의도. 위로 쓸기·휠 아래·아래 방향키는 다음, 반대는 이전이다 */
export type NavIntent = 'next' | 'prev' | 'none'

export interface PointerGesture {
  /** 누른 자리에서 뗀 자리까지의 이동(px). 아래·오른쪽이 양수다 */
  dx: number
  dy: number
  /** 누르고 있던 시간(ms) */
  dtMs: number
}

/** 손가락·마우스 한 번의 동작을 읽는다: 짧은 탭은 조작 장치, 위·아래 쓸기는 마디 이동이다 */
export function classifyPointer({ dx, dy, dtMs }: PointerGesture): 'tap' | NavIntent {
  const ax = Math.abs(dx)
  const ay = Math.abs(dy)
  if (ax <= TAP_MAX_MOVE_PX && ay <= TAP_MAX_MOVE_PX && dtMs <= TAP_MAX_MS) return 'tap'
  // 가로로 더 많이 움직인 동작은 마디 이동이 아니다
  if (ay < ax) return 'none'
  const intent: NavIntent = dy < 0 ? 'next' : 'prev'
  if (ay >= SWIPE_MIN_PX) return intent
  const velocity = dtMs > 0 ? ay / dtMs : Infinity
  if (ay >= FLICK_MIN_PX && velocity >= FLICK_VELOCITY_PX_PER_MS) return intent
  return 'none'
}

export function judgeWheel(deltaY: number): NavIntent {
  if (Math.abs(deltaY) < WHEEL_MIN_DELTA) return 'none'
  return deltaY > 0 ? 'next' : 'prev'
}

/** 키보드: 위·아래는 마디 이동, 스페이스는 일시정지·재생. 나머지는 null */
export function judgeKey(key: string): NavIntent | 'toggle' | null {
  if (key === 'ArrowDown') return 'next'
  if (key === 'ArrowUp') return 'prev'
  if (key === ' ' || key === 'Spacebar') return 'toggle'
  return null
}

export function isLocked(now: number, lockedUntil: number): boolean {
  return now < lockedUntil
}

export function nextLockUntil(now: number): number {
  return now + LOCK_MS
}

/** 이동할 마디 번호. 첫 마디에서 이전은 null(반응 없음), 마지막 마디에서 다음은 처음(0)이다 */
export function resolveTarget(current: number, count: number, intent: NavIntent): number | null {
  if (count <= 0 || intent === 'none') return null
  if (intent === 'prev') return current <= 0 ? null : current - 1
  return current >= count - 1 ? 0 : current + 1
}
