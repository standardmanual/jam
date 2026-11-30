'use client'

import { useEffect, useState } from 'react'
import { BROWSER_FRAME_SCHEDULER, createFrameCoalescer, type FrameCoalescer } from './frameCoalescer'

/**
 * 같은 프레임 안의 여러 호출을 마지막 한 번으로 줄여 `fn`에 넘긴다(티켓 20261130_1736).
 * `fn`은 매 렌더의 최신 함수를 쓰고, 컴포넌트가 사라질 때 쌓인 값이 있으면 마지막으로 한 번 반영한다.
 */
export function useFrameCoalescedUpdate<A extends unknown[]>(
  fn: (...args: A) => void
): FrameCoalescer<A> {
  const [coalescer] = useState(() => createFrameCoalescer<A>(fn, BROWSER_FRAME_SCHEDULER))
  useEffect(() => {
    coalescer.setRun(fn)
  })
  useEffect(() => () => coalescer.flush(), [coalescer])
  return coalescer
}
