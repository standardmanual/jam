/**
 * 캡처 이미지를 판 창 안에 놓는 계산 (티켓 20261201_0030 C-2). 값만 받는 순수 함수다.
 *
 * 이미지는 창 폭 × zoom 폭으로 그리고, 대상 요소(focus, 이미지 비율)가 창 안 anchor 비율 자리에 오게 옮긴다.
 * clamp가 켜져 있으면 이미지가 창을 항상 덮도록 옮김을 제한한다(대상이 가장자리 쪽이면 anchor에 못 닿는다).
 * 손가락 점·확대 중심은 손으로 맞추지 않고 이 계산의 `at()`으로만 얻는다.
 */
import type { Ratio } from './captureMeta'

export interface CaptureViewInput {
  /** 판 창 크기(판 px) */
  winW: number
  winH: number
  /** 이미지 높이/폭 */
  aspect: number
  zoom: number
  /** 확대 중심이 될 대상의 이미지 비율 */
  focus: Ratio
  /** 대상이 놓일 창 안 위치 비율 */
  anchor: Ratio
  /** 위로 더 넘긴 양(판 px, 0 이상) */
  scrollY?: number
  clamp?: boolean
}

export interface CaptureView {
  /** 그려지는 이미지 크기(판 px) */
  width: number
  height: number
  /** 창 왼쪽 위 기준 이미지 왼쪽 위 위치 */
  tx: number
  ty: number
  /** 이미지 비율 좌표가 창 안에서 놓이는 자리(판 px) */
  at: (ratio: Ratio) => { x: number; y: number }
  /** 위로 더 넘길 수 있는 최대량(판 px) */
  maxScroll: number
}

const clampTo = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

export function captureView({ winW, winH, aspect, zoom, focus, anchor, scrollY = 0, clamp = true }: CaptureViewInput): CaptureView {
  const width = winW * zoom
  const height = width * aspect
  let tx = anchor.x * winW - focus.x * width
  let ty = anchor.y * winH - focus.y * height - scrollY
  if (clamp) {
    tx = clampTo(tx, Math.min(0, winW - width), 0)
    ty = clampTo(ty, Math.min(0, winH - height), 0)
  }
  return {
    width,
    height,
    tx,
    ty,
    at: (r) => ({ x: tx + r.x * width, y: ty + r.y * height }),
    maxScroll: Math.max(0, height - winH),
  }
}

/** 화면 기준 글자 크기(px) = 실제 화면 글자 × 판 배율 × 판 안 확대 × 카메라 배율 */
export function screenTextPx(realPx: number, panelScale: number, zoom: number, cameraScale: number): number {
  return realPx * panelScale * zoom * cameraScale
}
