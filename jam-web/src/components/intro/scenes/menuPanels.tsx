'use client'

import type { CSSProperties } from 'react'
import Image from 'next/image'
import { d } from '@/lib/i18n'
import Button from '@/components/ui/Button'

/**
 * 오픈 마디 ①·②와 시나리오 B가 쓰는 작은 조각(동기화 알약·배지 그림)과 캡처 판 틀 값. 메뉴·시나리오 D·B의 판은 실제 화면 캡처로 바뀌어 여기서 지웠고(티켓 20261201_0030·0201),
 * 어느 장면도 쓰지 않는 메뉴 판·눌림·탭바 조립은 티켓 20261201_1257, 오픈 ②의 투데이 판(TodayPanel·Gauge·PanelFrame)은 티켓 20261201_1443에서 지웠다.
 * 판 틀 모서리 클래스(PANEL_FRAME_CLASS·frameStyle)는 캡처 판(CapturePanel)도 쓴다.
 * 시각 값은 정본이 정하고, 이 파일은 위치·크기·간격·opacity·transform·transition만 쓴다.
 */


/** 판 틀 모서리 클래스. 캡처 판(CapturePanel)도 같은 값을 쓴다 */
export const PANEL_FRAME_CLASS = 'relative overflow-hidden rounded-2xl'

export const frameStyle = (height: number): CSSProperties =>
  ({ width: '100%', height, background: 'var(--background)', '--topnav-safe-top': '0px', pointerEvents: 'none' }) as CSSProperties

/** 동기화 알약(정본 Button). 오픈 마디 ①의 슬롯이 쓴다 */
export function SyncPill() {
  return (
    <Button size="sm" tabIndex={-1} aria-hidden="true" style={{ pointerEvents: 'none', minHeight: 36 }}>
      {d.today.syncButton}
    </Button>
  )
}

export function BadgeThumb({ src, size }: { src: string; size: number }) {
  return <Image src={src} alt="" width={size} height={size} unoptimized style={{ width: size, height: size, objectFit: 'contain' }} />
}
