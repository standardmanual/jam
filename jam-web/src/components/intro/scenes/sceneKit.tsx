'use client'

import type { CSSProperties, ReactNode } from 'react'
import { captureAspect, firstAvailable, targetRatio, type CaptureId, type CaptureTargetName, type Ratio } from '@/lib/introCapture/captureMeta'
import { captureView, type CaptureView } from '@/lib/introCapture/captureView'
import {
  MENU_CAPTURE_ANCHOR,
  MENU_CAPTURE_SCROLL_MS,
  MENU_CAPTURE_ZOOM,
  MENU_MID_PANEL_HEIGHT,
  MENU_PANEL_WIDTH,
  SCENARIO_GAUGE_BOX,
  SCENARIO_GAUGE_WINDOW_HEIGHT,
  SCENARIO_GAUGE_ZOOM,
  STAGE_HEIGHT,
} from '../introConfig'
import { Camera } from '../IntroStage'
import { BlurIn } from '../motion/BlurIn'
import { TapDot } from '../motion/TapDot'
import { CapturePanel, type CaptureLayer } from './CapturePanel'

/**
 * 시나리오 마디(D·B)가 같이 쓰는 장면 부품 (티켓 20261130_2217, 판은 실제 화면 캡처로 교체 — 티켓 20261201_0201 C-3).
 * 큰 글자는 판 밖 레이어(--foreground-on-page)다. 캡처가 없으면 글자 없는 빈 판 틀과 판 가운데 좌표로 물러선다.
 */

export const bigText: CSSProperties = { color: 'var(--foreground-on-page)', lineHeight: 1.3 }
export const FILL = { position: 'absolute', inset: 0 } as const
export const BIG_CLASS = 'flex flex-col justify-center text-2xl font-extrabold whitespace-nowrap break-keep'
/** 판이 흐림에서 들어오는 시각 관례(menuScenes와 같다) */
export const PANEL_IN_AT = 60
export const DOT_START_Y = 120

export interface Point {
  x: number
  y: number
}

export interface CaptureFocus {
  id: CaptureId
  name: CaptureTargetName
}

/** 같은 자리에 겹칠 캡처 한 장의 후보. 앞선 id부터 파일(meta 항목)이 있는 첫 것을 쓴다(지도 캡처가 들어오면 앞선 지도 id가 대신한다) */
export const layer = (ids: readonly CaptureId[], visible: boolean): CaptureLayer => ({ id: firstAvailable(ids), visible })

/** 중경 판 창 안 캡처 위치. focus 대상이 anchor 자리에 오고, 대상이 없으면 위쪽 가운데에 붙는다 */
export function midView(aspectIds: readonly CaptureId[], focus: CaptureFocus | null, scrollY = 0, anchor: Point = MENU_CAPTURE_ANCHOR): CaptureView {
  const id = firstAvailable(aspectIds)
  return captureView({
    winW: MENU_PANEL_WIDTH,
    winH: MENU_MID_PANEL_HEIGHT,
    aspect: captureAspect(id ?? aspectIds[0]),
    zoom: MENU_CAPTURE_ZOOM,
    focus: focus ? targetRatio(focus.id, focus.name) : { x: 0.5, y: 0 },
    anchor: focus ? anchor : { x: 0.5, y: 0 },
    scrollY,
  })
}

export const midPanel = (layers: readonly CaptureLayer[], view: CaptureView, reduced: boolean, moveMs?: number) => (
  <CapturePanel width={MENU_PANEL_WIDTH} height={MENU_MID_PANEL_HEIGHT} layers={layers} view={view} reduced={reduced} moveMs={moveMs ?? MENU_CAPTURE_SCROLL_MS} />
)

/** 손가락 점: start부터 end 전까지 보인다. 움직임 줄이기에서는 그리지 않는다 */
export function Dot({ time, start, end, from, to, moveMs, reduced }: { time: number; start: number; end: number; from: Point; to: Point; moveMs: number; reduced: boolean }) {
  if (reduced) return null
  return <TapDot elapsedMs={time >= start && time < end ? time - start : -1} from={from} to={to} moveMs={moveMs} reduced={reduced} />
}

/** 챕터 게이지 캡처(판 밖 오른쪽 자리, 카메라 없음). 게이지 카드가 창에 가득 차게 확대 중심을 meta 좌표 `chapterGauge`에 둔다 */
export function GaugePanel({ ids, shown, reduced }: { ids: readonly CaptureId[]; shown: number; reduced: boolean }) {
  const main = firstAvailable(ids)
  const view = captureView({
    winW: SCENARIO_GAUGE_BOX.width,
    winH: SCENARIO_GAUGE_WINDOW_HEIGHT,
    aspect: captureAspect(main ?? ids[0]),
    zoom: SCENARIO_GAUGE_ZOOM,
    focus: targetRatio(main ?? ids[0], 'chapterGauge'),
    anchor: { x: 0.5, y: 0.5 },
  })
  return (
    <div
      style={{
        position: 'absolute',
        left: SCENARIO_GAUGE_BOX.left,
        width: SCENARIO_GAUGE_BOX.width,
        top: (STAGE_HEIGHT - SCENARIO_GAUGE_WINDOW_HEIGHT) / 2,
      }}
    >
      <CapturePanel
        width={SCENARIO_GAUGE_BOX.width}
        height={SCENARIO_GAUGE_WINDOW_HEIGHT}
        layers={ids.map((id, i) => layer([id], i === shown))}
        view={view}
        reduced={reduced}
      />
    </div>
  )
}

/** 눌림 구간(ms) 안인가 */
export const within = (time: number, at: number, ms: number) => time >= at && time < at + ms

/** 손가락 점이 대상 위로 올라오는 시간(ms)과 출발 위치 어긋남(대상 기준). 시나리오 C·A가 같이 쓴다 */
export const DOT_MOVE = 600
export const DOT_FROM_OFFSET = { x: 20, y: DOT_START_Y }

/** 중경 판 창 안 캡처 위치(배율·놓일 자리를 고를 수 있다). 대상 비율은 meta 좌표에서만 나온다 */
export function view(ids: readonly CaptureId[], focus: Ratio, zoom: number, anchor: Ratio): CaptureView {
  const id = firstAvailable(ids)
  return captureView({ winW: MENU_PANEL_WIDTH, winH: MENU_MID_PANEL_HEIGHT, aspect: captureAspect(id ?? ids[0]), zoom, focus, anchor })
}

/** 카메라 한 대 안에 판(흐림 등장)과 점을 놓는다. 점 좌표는 판 좌표다 */
export function Stage({ show, reduced, panel, dots, distance = 'mid', moveMs }: { show: boolean; reduced: boolean; panel: ReactNode; dots?: ReactNode; distance?: 'far' | 'mid'; moveMs?: number }) {
  return (
    <Camera distance={distance} reduced={reduced} moveMs={moveMs}>
      <BlurIn show={show} reduced={reduced}>
        {panel}
      </BlurIn>
      {dots}
    </Camera>
  )
}
