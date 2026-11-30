'use client'

import type { CSSProperties, ReactNode } from 'react'
import { CAMERA, EASE_OUT, SCENARIO_ZOOM } from '../introConfig'
import { BlurIn } from '../motion/BlurIn'
import { TapDot } from '../motion/TapDot'

/**
 * 시나리오 마디(D·B)가 같이 쓰는 장면 부품. 시나리오 D 파일에 있던 비공개 함수를 그대로 옮겼다(티켓 20261130_2217).
 * 큰 글자는 판 밖 레이어(--foreground-on-page)다.
 */

export const bigText: CSSProperties = { color: 'var(--foreground-on-page)', lineHeight: 1.3 }
export const FILL = { position: 'absolute', inset: 0 } as const
export const BIG_CLASS = 'flex flex-col justify-center text-2xl font-extrabold whitespace-nowrap break-keep'
const PANEL_RISE_PX = 120
const RISE_MS = 600
const ZOOM_MS = 700
export const DOT_START_Y = 120

export interface Point {
  x: number
  y: number
}

/** 판이 아래에서 올라오고(risen) 흐려지며 빠진다(gone) */
export function Rise({ risen, gone, reduced, children }: { risen: boolean; gone: boolean; reduced: boolean; children: ReactNode }) {
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: '100%',
        transform: `translateY(${risen ? 0 : PANEL_RISE_PX}px)`,
        opacity: risen ? 1 : 0,
        transition: reduced ? 'none' : `transform ${RISE_MS}ms ${EASE_OUT}, opacity ${RISE_MS}ms ${EASE_OUT}`,
      }}
    >
      <BlurIn show={!gone} reduced={reduced}>
        {children}
      </BlurIn>
    </div>
  )
}

/** 중경 카메라 안에서 판을 더 당긴다: 판 좌표의 center가 무대 좌표 target에 오도록 옮기고 zoom배 한다 */
export function zoomStyle(on: boolean, center: Point, target: Point, reduced: boolean, zoom: number = SCENARIO_ZOOM): CSSProperties {
  const k = on ? zoom : 1
  const tx = on ? (target.x - CAMERA.mid.x) / CAMERA.mid.scale - k * center.x : 0
  const ty = on ? (target.y - CAMERA.mid.y) / CAMERA.mid.scale - k * center.y : 0
  return {
    position: 'absolute',
    left: 0,
    top: 0,
    width: '100%',
    transformOrigin: '0 0',
    transform: `translate(${tx}px, ${ty}px) scale(${k})`,
    transition: reduced ? 'none' : `transform ${ZOOM_MS}ms ${EASE_OUT}`,
  }
}

interface DotProps {
  time: number
  start: number
  end: number
  from: Point
  to: Point
  moveMs: number
  reduced: boolean
}

/** 손가락 점: start부터 end 전까지 보인다. 움직임 줄이기에서는 그리지 않는다 */
export function Dot({ time, start, end, from, to, moveMs, reduced }: DotProps) {
  if (reduced) return null
  return <TapDot elapsedMs={time >= start && time < end ? time - start : -1} from={from} to={to} moveMs={moveMs} reduced={reduced} />
}

/** 눌림 구간(ms) 안인가 */
export const within = (time: number, at: number, ms: number) => time >= at && time < at + ms
export const PRESS_HOLD_MS = 300
