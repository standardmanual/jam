'use client'

import Image from 'next/image'
import { d } from '@/lib/i18n'
import Button from '@/components/ui/Button'

/**
 * 오픈 마디 ①과 시나리오 B가 쓰는 작은 조각(동기화 알약·배지 그림). 메뉴·시나리오의 판은 실제 화면 캡처(CapturePanel)가 폰 목업(PhoneMockup) 안에 그린다.
 * 시각 값은 정본이 정하고, 이 파일은 위치·크기·간격·opacity·transform·transition만 쓴다.
 */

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
