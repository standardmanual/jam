'use client'

import { useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { EASE_IN, EASE_OUT, ENTER_MS, INTRO_BLUR_ENABLED, LEAVE_MS } from '../introConfig'

interface BlurInProps {
  /** 켜지면 등장하고 꺼지면 빠진다 */
  show: boolean
  reduced?: boolean
  children: ReactNode
  className?: string
  style?: CSSProperties
}

function transitionFor(show: boolean, reduced: boolean): string {
  if (reduced) return 'none'
  const ms = show ? ENTER_MS : LEAVE_MS
  const ease = show ? EASE_OUT : EASE_IN
  return ['opacity', 'transform', 'filter'].map((p) => `${p} ${ms}ms ${ease}`).join(', ')
}

/**
 * 흐림 등장(티켓 20261130_1518): blur + opacity + 살짝 scale. `INTRO_BLUR_ENABLED`가 꺼지면 scale·opacity만 쓴다.
 * 퇴장은 등장보다 빠르게 흐려지며 빠진다. 움직임 줄이기에서는 전환 없이 켜고 끈다.
 * 흐림은 이 요소 하나에만 걸고, will-change는 움직이는 동안에만 둔다.
 */
export function BlurIn({ show, reduced = false, children, className, style }: BlurInProps) {
  const [moving, setMoving] = useState(false)
  const [prevShow, setPrevShow] = useState(show)
  if (prevShow !== show) {
    setPrevShow(show)
    if (!reduced) setMoving(true)
  }

  const blur = INTRO_BLUR_ENABLED && !reduced
  return (
    <div
      className={className}
      onTransitionEnd={() => setMoving(false)}
      style={{
        opacity: show ? 1 : 0,
        transform: show || reduced ? 'scale(1)' : 'scale(0.96)',
        filter: blur ? (show ? 'blur(0px)' : 'blur(8px)') : undefined,
        transition: transitionFor(show, reduced),
        willChange: moving ? 'opacity, transform, filter' : undefined,
        ...style,
      }}
    >
      {children}
    </div>
  )
}
