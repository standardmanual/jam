'use client'

import { useEffect, useRef } from 'react'
import { EASE_OUT } from '../introConfig'

interface Point {
  x: number
  y: number
}

interface TapDotProps {
  /** 손가락 점이 나타난 뒤 지난 시간(ms). 0 미만이면 보이지 않는다 */
  elapsedMs: number
  from: Point
  to: Point
  /** 점이 from에서 to로 움직이는 시간(ms) */
  moveMs: number
  reduced?: boolean
}

const DOT_SIZE = 18
const RIPPLE_SIZE = 56
const RIPPLE_MS = 600

/**
 * 손가락 점과 누름 물결(티켓 20261130_1518). 원인이 먼저 보이도록 점이 이동하고(moveMs), 닿는 순간 물결이 한 번 퍼진다.
 * 좌표는 이 요소를 놓은 레이어 기준이다. 움직임 줄이기에서는 도착한 자리에 점만 보이고 물결은 없다.
 */
export function TapDot({ elapsedMs, from, to, moveMs, reduced = false }: TapDotProps) {
  const rippleRef = useRef<HTMLSpanElement>(null)
  const visible = elapsedMs >= 0
  // 나타나는 순간부터 이동하고, moveMs가 지나 도착하면 눌린다
  const arrived = reduced || elapsedMs >= moveMs
  const pos = visible ? to : from

  useEffect(() => {
    if (!arrived || reduced) return
    const anim = rippleRef.current?.animate(
      [
        { opacity: 0.6, transform: 'translate(-50%, -50%) scale(0.2)' },
        { opacity: 0, transform: 'translate(-50%, -50%) scale(1)' },
      ],
      { duration: RIPPLE_MS, easing: EASE_OUT, fill: 'forwards' },
    )
    return () => anim?.cancel()
  }, [arrived, reduced])

  return (
    <span aria-hidden="true" className="pointer-events-none absolute left-0 top-0" style={{ opacity: visible ? 1 : 0 }}>
      <span
        ref={rippleRef}
        className="absolute rounded-full"
        style={{
          left: to.x,
          top: to.y,
          width: RIPPLE_SIZE,
          height: RIPPLE_SIZE,
          background: 'var(--foreground-on-page)',
          opacity: 0,
          transform: 'translate(-50%, -50%) scale(0.2)',
        }}
      />
      <span
        className="absolute rounded-full"
        style={{
          width: DOT_SIZE,
          height: DOT_SIZE,
          background: 'var(--foreground-on-page)',
          transform: `translate(${pos.x - DOT_SIZE / 2}px, ${pos.y - DOT_SIZE / 2}px)`,
          transition: reduced ? 'none' : `transform ${moveMs}ms ${EASE_OUT}`,
        }}
      />
    </span>
  )
}
