'use client'

import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, PointerEventHandler, ReactNode } from 'react'
import { CAMERA, EASE_OUT, PANEL_HEIGHT, STAGE_HEIGHT, STAGE_WIDTH, type CameraDistance } from './introConfig'

interface CameraProps {
  distance: CameraDistance
  children: ReactNode
  /** 카메라가 한 단계에서 다른 단계로 옮겨 가는 시간(ms) */
  moveMs?: number
  reduced?: boolean
}

/**
 * 카메라 거리 3단계(티켓 20261130_1518). 판 레이어 하나에 translate·scale만 건다. 판은 서비스 열 폭(`--app-max-width`) 기준으로 그린다.
 * 안의 요소는 눌리지 않는다(pointer-events none).
 */
export function Camera({ distance, children, moveMs = 700, reduced = false }: CameraProps) {
  const { x, y, scale } = CAMERA[distance]
  const style: CSSProperties = {
    position: 'absolute',
    left: 0,
    top: 0,
    width: 'var(--app-max-width)',
    height: PANEL_HEIGHT,
    transformOrigin: '0 0',
    transform: `translate(${x}px, ${y}px) scale(${scale})`,
    transition: reduced ? 'none' : `transform ${moveMs}ms ${EASE_OUT}`,
    pointerEvents: 'none',
  }
  return <div style={style}>{children}</div>
}

interface IntroStageProps {
  /** 무대 좌표(640×360)로 그린 장면 */
  children: ReactNode
  /** 화면 크기대로 그리는 조각(조작 장치·위치 표시) */
  overlay?: ReactNode
  ariaLabel: string
  attachStage: (el: HTMLElement | null) => void
  stageProps: {
    onPointerDown: PointerEventHandler
    onPointerUp: PointerEventHandler
    onPointerCancel: PointerEventHandler
  }
}

/**
 * 검정 바탕 위 16:9 무대(티켓 20261130_1518). 실제 보이는 높이(100dvh)와 폭에 맞춰 비율을 지키며 줄이거나 늘린다.
 * 무대 바깥은 검정이고, 가로에서는 좌우 safe-area를 무대 바깥에 둔다. 당겨서 새로고침·주소창 접힘을 막는다.
 */
export default function IntroStage({ children, overlay, ariaLabel, attachStage, stageProps }: IntroStageProps) {
  const boxRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState<number | null>(null)

  useEffect(() => {
    const box = boxRef.current
    if (!box) return
    const observer = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / STAGE_WIDTH))
    observer.observe(box)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={attachStage}
      role="group"
      aria-label={ariaLabel}
      {...stageProps}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100dvh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
        background: 'var(--intro-stage-background)',
        touchAction: 'none',
        overscrollBehavior: 'none',
        userSelect: 'none',
      }}
    >
      <div
        ref={boxRef}
        style={{
          position: 'relative',
          width: 'min(100%, calc(100dvh * 16 / 9))',
          aspectRatio: '16 / 9',
          overflow: 'hidden',
          visibility: scale === null ? 'hidden' : 'visible',
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: STAGE_WIDTH,
            height: STAGE_HEIGHT,
            transformOrigin: '0 0',
            transform: `scale(${scale ?? 1})`,
          }}
        >
          {children}
        </div>
        {overlay}
      </div>
    </div>
  )
}
