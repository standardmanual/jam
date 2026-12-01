'use client'

import type { CSSProperties } from 'react'
import { captureAspect, firstAvailable, type CaptureId, type Ratio } from '@/lib/introCapture/captureMeta'
import { captureView, type CaptureView } from '@/lib/introCapture/captureView'
import {
  MENU_CAPTURE_SCROLL_MS,
  PHONE_BEZEL,
  PHONE_GAP,
  PHONE_HEIGHT,
  PHONE_SCREEN_HEIGHT,
  PHONE_SCREEN_WIDTH,
  PHONE_SIDE_X,
  PHONE_TEXT_GAP,
  PHONE_TEXT_WIDTH,
  PHONE_TOP,
  PHONE_WIDTH,
  STAGE_WIDTH,
} from '../introConfig'
import { BlurIn } from '../motion/BlurIn'
import { TapDot } from '../motion/TapDot'
import { CapturePanel, type CaptureLayer } from './CapturePanel'

/**
 * 시나리오·철학·오픈 마디가 같이 쓰는 장면 부품 (티켓 20261130_2217, 판은 실제 화면 캡처로 교체 — 티켓 20261201_0201 C-3, 폰 목업 20261201_1850 C-7).
 * 서비스 화면은 폰 목업(PhoneMockup) 안에 캡처 한 장을 화면 폭 100%로 통째로 놓는다 — 카메라·확대로 자르지 않는다.
 * 폰은 무대 좌우 한쪽에 두고 큰 글자는 반대편에 둔다. 한 마디 안에서는 폰 자리를 고정하고 화면(캡처)만 크로스페이드한다.
 * 큰 글자는 판 밖 레이어(--foreground-on-page)다. 캡처가 없으면 글자 없는 빈 폰 화면과 화면 가운데 좌표로 물러선다.
 */

export const bigText: CSSProperties = { color: 'var(--foreground-on-page)', lineHeight: 1.3 }
export const FILL = { position: 'absolute', inset: 0 } as const
export const BIG_CLASS = 'flex flex-col justify-center text-2xl font-extrabold whitespace-nowrap break-keep'
/** 폰이 흐림에서 들어오는 시각 관례(menuScenes와 같다) */
export const PANEL_IN_AT = 60
export const DOT_START_Y = 120

export interface Point {
  x: number
  y: number
}

/** 폰이 놓이는 쪽. 큰 글자는 반대편이다 */
export type PhoneSide = 'left' | 'right'

/** 같은 자리에 겹칠 캡처 한 장의 후보. 앞선 id부터 파일(meta 항목)이 있는 첫 것을 쓴다(지도 캡처가 들어오면 앞선 지도 id가 대신한다) */
export const layer = (ids: readonly CaptureId[], visible: boolean): CaptureLayer => ({ id: firstAvailable(ids), visible })

/** 폰 왼쪽 위치(무대 px). slot은 같은 쪽에 폰이 둘일 때 바깥에서 안쪽으로 센 순번(0이 가장자리 쪽)이다 */
export function phoneLeft(side: PhoneSide, slot = 0): number {
  const step = PHONE_WIDTH + PHONE_GAP
  return side === 'left' ? PHONE_SIDE_X + slot * step : STAGE_WIDTH - PHONE_SIDE_X - PHONE_WIDTH - slot * step
}

/** 폰 반대편 큰 글자 영역(무대 px). 폰 `phones`대가 나란히 있을 때 그 옆 빈자리에 둔다 */
export function phoneTextBox(side: PhoneSide, phones = 1): { left: number; width: number } {
  // 폰이 둘이면 남는 자리가 좁아 폰 묶음과의 간격 안으로 폭을 줄인다
  if (side === 'right') return { left: PHONE_SIDE_X, width: Math.min(PHONE_TEXT_WIDTH, phoneLeft('right', phones - 1) - PHONE_TEXT_GAP - PHONE_SIDE_X) }
  const left = PHONE_SIDE_X + phones * PHONE_WIDTH + (phones - 1) * PHONE_GAP + PHONE_TEXT_GAP
  return { left, width: Math.min(PHONE_TEXT_WIDTH, STAGE_WIDTH - PHONE_SIDE_X / 2 - left) }
}

/** 폰 반대편 큰 글자 상자의 스타일(세로 가운데) */
export const textBoxStyle = (side: PhoneSide, phones = 1): CSSProperties => ({ ...bigText, position: 'absolute', top: 0, bottom: 0, ...phoneTextBox(side, phones) })

/** 폰 화면 안 캡처 위치: 폭 100%, 위 정렬. scrollY만큼 위로 넘긴다(긴 캡처 ⑦·⑩·⑰만 쓴다). 대상 비율은 meta 좌표에서만 나온다 */
export function phoneView(ids: readonly CaptureId[], scrollY = 0): CaptureView {
  const id = firstAvailable(ids)
  return captureView({
    winW: PHONE_SCREEN_WIDTH,
    winH: PHONE_SCREEN_HEIGHT,
    aspect: captureAspect(id ?? ids[0]),
    zoom: 1,
    focus: { x: 0.5, y: 0 },
    anchor: { x: 0.5, y: 0 },
    scrollY,
  })
}

/** 화면보다 긴 캡처에서 focus 대상이 화면 안 anchorY 높이에 오게 넘긴 위치. 긴 캡처 한 장(컬렉션)만 쓴다 */
export function phoneViewFocus(ids: readonly CaptureId[], focus: Ratio, anchorY: number): CaptureView {
  const id = firstAvailable(ids)
  return captureView({ winW: PHONE_SCREEN_WIDTH, winH: PHONE_SCREEN_HEIGHT, aspect: captureAspect(id ?? ids[0]), zoom: 1, focus, anchor: { x: 0.5, y: anchorY } })
}

/** 폰 화면 안 이미지 비율 좌표가 무대에서 놓이는 자리. 점·커서는 이 값으로 놓는다(손으로 맞추지 않는다) */
export function screenPoint(side: PhoneSide, view: CaptureView, ratio: Ratio, slot = 0): Point {
  const at = view.at(ratio)
  return { x: phoneLeft(side, slot) + PHONE_BEZEL + at.x, y: PHONE_TOP + PHONE_BEZEL + at.y }
}

interface PhoneSlotProps {
  side: PhoneSide
  slot?: number
  /** 옆으로 더 옮긴 거리(무대 px). 폰 전체 패닝에서 두 번째 폰이 무대 밖에 놓일 때 쓴다 */
  dx?: number
  show: boolean
  reduced: boolean
  layers: readonly CaptureLayer[]
  view: CaptureView
  moveMs?: number
}

/** 폰 한 대(흐림 등장). 안은 캡처 층이고, 같은 마디 안에서는 자리를 옮기지 않는다 */
export function PhoneSlot({ side, slot = 0, dx = 0, show, reduced, layers, view, moveMs = MENU_CAPTURE_SCROLL_MS }: PhoneSlotProps) {
  return (
    <BlurIn show={show} reduced={reduced} style={{ position: 'absolute', left: phoneLeft(side, slot) + dx, top: PHONE_TOP, width: PHONE_WIDTH, height: PHONE_HEIGHT }}>
      <CapturePanel layers={layers} view={view} reduced={reduced} moveMs={moveMs} />
    </BlurIn>
  )
}

/** 손가락 점: start부터 end 전까지 보인다. 움직임 줄이기에서는 그리지 않는다 */
export function Dot({ time, start, end, from, to, moveMs, reduced }: { time: number; start: number; end: number; from: Point; to: Point; moveMs: number; reduced: boolean }) {
  if (reduced) return null
  return <TapDot elapsedMs={time >= start && time < end ? time - start : -1} from={from} to={to} moveMs={moveMs} reduced={reduced} />
}

/** 챕터 게이지 캡처(폰 한 대). 게이지가 보이는 투데이 캡처 층 중 shown 번째가 보인다 */
export function GaugePanel({ ids, shown, show = true, reduced, side, slot = 0 }: { ids: readonly CaptureId[]; shown: number; show?: boolean; reduced: boolean; side: PhoneSide; slot?: number }) {
  return <PhoneSlot side={side} slot={slot} show={show} reduced={reduced} layers={ids.map((id, i) => layer([id], show && i === shown))} view={phoneView(ids)} />
}

/** 눌림 구간(ms) 안인가 */
export const within = (time: number, at: number, ms: number) => time >= at && time < at + ms

/** 손가락 점이 대상 위로 올라오는 시간(ms)과 출발 위치 어긋남(대상 기준). 시나리오 C·A가 같이 쓴다 */
export const DOT_MOVE = 600
export const DOT_FROM_OFFSET = { x: 20, y: DOT_START_Y }
