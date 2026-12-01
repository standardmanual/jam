'use client'

import Image from 'next/image'
import { captureEntry, captureSrc, type CaptureId, type CaptureMeta, captureMeta } from '@/lib/introCapture/captureMeta'
import type { CaptureView } from '@/lib/introCapture/captureView'
import { EASE_OUT, ENTER_MS, MENU_CAPTURE_SCROLL_MS, PHONE_SCREEN_HEIGHT, PHONE_SCREEN_WIDTH } from '../introConfig'
import { PhoneMockup } from './PhoneMockup'

/** 겹쳐 놓은 캡처 한 장. visible이 바뀌면 불투명도로 바뀌어 끼워진다 */
export interface CaptureLayer {
  id: CaptureId | null
  visible: boolean
}

interface CapturePanelProps {
  layers: readonly CaptureLayer[]
  /** 이미지 위치·크기(폰 화면 기준). 모든 층이 같은 자리·크기에 겹친다. 이미지 폭은 폰 화면 폭 100%다 */
  view: CaptureView
  reduced?: boolean
  /** 위치(translate) 전환 시간(ms). 0이면 바로 옮긴다. 긴 캡처(⑦·⑩)만 이 값으로 넘어간다 */
  moveMs?: number
  meta?: CaptureMeta
}

/**
 * 실제 서비스 화면 캡처를 폰 목업 안에 놓는다 (티켓 20261201_0030 C-2, 폰 목업 20261201_1850 C-7). 이미지와 위치·크기만 쓰고 화면을 다시 그리지 않는다.
 * 이미지는 폰 화면 폭 100%·비율 유지·위 정렬이라 정착한 장면에서 네 가장자리가 잘리지 않는다. 긴 캡처만 translateY로 넘긴다.
 * 이미지 항목이 없으면(캡처 전·읽기 실패) 같은 크기의 글자 없는 빈 폰 화면만 보인다 — 요청도 오류도 없다.
 * next/image는 unoptimized라 같은 출처 정적 파일만 요청한다.
 */
export function CapturePanel({ layers, view, reduced = false, moveMs = MENU_CAPTURE_SCROLL_MS, meta = captureMeta }: CapturePanelProps) {
  return (
    <PhoneMockup screenWidth={PHONE_SCREEN_WIDTH} screenHeight={PHONE_SCREEN_HEIGHT}>
      <div
        data-capture-panel=""
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: PHONE_SCREEN_WIDTH,
          height: PHONE_SCREEN_HEIGHT,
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
    </PhoneMockup>
  )
}
