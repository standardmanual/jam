'use client'

import type { CSSProperties, ReactNode } from 'react'
import { PHONE_BEZEL, PHONE_PUNCH_SIZE, PHONE_PUNCH_TOP } from '../introConfig'

interface PhoneMockupProps {
  /** 화면 크기(무대 px). 폭·높이를 고정해 이미지가 늦게 떠도 레이아웃이 밀리지 않는다 */
  screenWidth: number
  screenHeight: number
  children: ReactNode
}

/**
 * 폰 목업 (티켓 20261201_1850 C-7). 서비스 화면 캡처를 잘림 없이 담는 장식 틀이다.
 * 베젤은 단색 면(--background-inverse) + 1px 선(--border-on-page) + 펀치홀 하나(--intro-stage-background)뿐이고, 그림자·유리·반사·버튼 돌기는 없다.
 * 화면 바탕은 --background라 캡처가 없을 때도 같은 크기의 글자 없는 빈 폰 화면이 보인다. 장식이라 aria-hidden이고 눌림을 받지 않는다.
 * 시계·상태 바·홈 바는 그리지 않는다(캡처에 있으면 그대로 나온다).
 */
export function PhoneMockup({ screenWidth, screenHeight, children }: PhoneMockupProps) {
  const frame: CSSProperties = {
    boxSizing: 'border-box',
    width: screenWidth + PHONE_BEZEL * 2,
    height: screenHeight + PHONE_BEZEL * 2,
    // 베젤 6 = 둘레 선 1 + 안쪽 면 5
    padding: PHONE_BEZEL - 1,
    background: 'var(--background-inverse)',
    border: '1px solid var(--border-on-page)',
    pointerEvents: 'none',
  }
  const screen: CSSProperties = { width: screenWidth, height: screenHeight, background: 'var(--background)' }
  const punch: CSSProperties = {
    position: 'absolute',
    left: (screenWidth + PHONE_BEZEL * 2 - PHONE_PUNCH_SIZE) / 2,
    top: PHONE_BEZEL + PHONE_PUNCH_TOP,
    width: PHONE_PUNCH_SIZE,
    height: PHONE_PUNCH_SIZE,
    background: 'var(--intro-stage-background)',
  }
  return (
    <div aria-hidden="true" data-phone-mockup="" className="relative rounded-3xl" style={frame}>
      <div className="relative overflow-hidden rounded-2xl" style={screen}>
        {children}
      </div>
      <span className="absolute rounded-full" style={punch} />
    </div>
  )
}
