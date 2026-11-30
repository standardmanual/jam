'use client'

import Image from 'next/image'
import { captureEntry, captureSrc, type CaptureId, type CaptureMeta, captureMeta } from '@/lib/introCapture/captureMeta'
import type { CaptureView } from '@/lib/introCapture/captureView'
import { EASE_OUT, ENTER_MS, MENU_CAPTURE_SCROLL_MS } from '../introConfig'
import { frameStyle, PANEL_FRAME_CLASS } from './menuPanels'

/** 겹쳐 놓은 캡처 한 장. visible이 바뀌면 불투명도로 바뀌어 끼워진다 */
export interface CaptureLayer {
  id: CaptureId | null
  visible: boolean
}

interface CapturePanelProps {
  /** 판 창 크기(판 px). 폭·높이를 고정해 이미지가 늦게 떠도 레이아웃이 밀리지 않는다 */
  width: number
  height: number
  layers: readonly CaptureLayer[]
  /** 이미지 위치·크기. 모든 층이 같은 자리·크기에 겹친다 */
  view: CaptureView
  reduced?: boolean
  /** 위치(translate) 전환 시간(ms). 0이면 바로 옮긴다 */
  moveMs?: number
  meta?: CaptureMeta
}

/**
 * 실제 서비스 화면 캡처를 판 자리에 놓는다 (티켓 20261201_0030 C-2). 이미지와 위치·크기만 쓰고 화면을 다시 그리지 않는다.
 * 이미지 항목이 없으면(캡처 전·읽기 실패) 같은 크기의 글자 없는 빈 판 틀만 보인다 — 요청도 오류도 없다.
 * next/image는 unoptimized라 같은 출처 정적 파일만 요청한다.
 */
export function CapturePanel({ width, height, layers, view, reduced = false, moveMs = MENU_CAPTURE_SCROLL_MS, meta = captureMeta }: CapturePanelProps) {
  return (
    <div data-capture-panel="" aria-hidden="true" className={PANEL_FRAME_CLASS} style={frameStyle(height)}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width,
          height,
          transform: `translate(${view.tx}px, ${view.ty}px)`,
          transition: reduced ? 'none' : `transform ${moveMs}ms ${EASE_OUT}`,
        }}
      >
        {layers.map((layer, i) => {
          const entry = layer.id ? captureEntry(layer.id, meta) : null
          if (!layer.id || !entry) return null
          return (
            <Image
              key={`${layer.id}-${i}`}
              data-capture-id={layer.id}
              src={captureSrc(layer.id)}
              alt=""
              width={entry.width}
              height={entry.height}
              unoptimized
              draggable={false}
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                maxWidth: 'none',
                width: view.width,
                height: (view.width * entry.height) / entry.width,
                opacity: layer.visible ? 1 : 0,
                transition: reduced ? 'none' : `opacity ${ENTER_MS}ms ${EASE_OUT}`,
              }}
            />
          )
        })}
      </div>
    </div>
  )
}
