'use client'

import type { CSSProperties, ReactNode } from 'react'
import Image from 'next/image'
import { d, t } from '@/lib/i18n'
import Button from '@/components/ui/Button'
import ChapterGaugeCard from '@/components/ui/ChapterGaugeCard'
import { TopNavBar } from '@/components/ui/TopNavBar'
import { PANEL_HEIGHT } from '../introConfig'
import { DEMO_CHAPTER } from '../demoData'

/**
 * 오픈 마디 ②가 쓰는 판(서비스 화면) 조립 (티켓 20261130_1843). 메뉴·시나리오 D·B의 판은 실제 화면 캡처로 바뀌어 여기서 지웠고(티켓 20261201_0030·0201), 어느 장면도 쓰지 않는 메뉴 판·눌림·탭바 조립은 티켓 20261201_1257에서 지웠다.
 * 판 틀 모서리 클래스(PANEL_FRAME_CLASS·frameStyle)는 캡처 판(CapturePanel)도 쓴다.
 * 정본·표시 전용 컴포넌트를 배치만 한다. 판 안은 눌리지 않는다(inert·pointer-events none·aria-hidden).
 * 시각 값은 정본이 정하고, 이 파일은 위치·크기·간격·opacity·transform·transition만 쓴다.
 */


/** 판 틀 모서리 클래스. 캡처 판(CapturePanel)도 같은 값을 쓴다 */
export const PANEL_FRAME_CLASS = 'relative overflow-hidden rounded-2xl'

export const frameStyle = (height: number): CSSProperties =>
  ({ width: '100%', height, background: 'var(--background)', '--topnav-safe-top': '0px', pointerEvents: 'none' }) as CSSProperties

interface PanelFrameProps {
  height: number
  nav: { logo?: ReactNode; centerSlot?: ReactNode }
  children: ReactNode
}

/** 판 틀: 윗줄(TopNavBar) · 내용. 내용이 넘치면 잘린다 */
function PanelFrame({ height, nav, children }: PanelFrameProps) {
  return (
    <div data-page-base="" aria-hidden="true" inert className={`${PANEL_FRAME_CLASS} flex flex-col`} style={frameStyle(height)}>
      <TopNavBar showBack={false} {...nav} headerStyle={{ position: 'relative' }} />
      <div className="relative min-h-0 flex-1 overflow-hidden">{children}</div>
    </div>
  )
}

/** 동기화 알약(정본 Button). 오픈 마디 ①의 슬롯과 ②의 판 윗줄이 쓴다 */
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

const logoMark = <span aria-hidden="true" className="jam-logo-mark block h-6 bg-foreground-on-page" />

/** 챕터 게이지 카드(정본 ChapterGaugeCard) 래퍼. 오픈 마디 ②의 기본 값이다 */
function Gauge() {
  const value = DEMO_CHAPTER
  const label = t(d.chapterGauge.ariaLabel, { chapterNo: value.chapterNo, tribeName: value.tribeName })
  const trackLabel = t(d.chapterGauge.trackAriaLabel, { filled: value.filled, required: value.required })
  return (
    <ChapterGaugeCard
      tribeName={value.tribeName}
      chapterNo={value.chapterNo}
      chapterLabel={d.chapterGauge.label}
      filled={value.filled}
      required={value.required}
      ariaLabel={label}
      trackAriaLabel={trackLabel}
    />
  )
}

/** 오픈 마디 ②의 인사말 판 */
export function TodayPanel() {
  const nav = { logo: logoMark, centerSlot: <SyncPill /> }
  return (
    <PanelFrame height={PANEL_HEIGHT} nav={nav}>
      <p className="m-0 p-4 text-xl font-extrabold break-keep" style={{ color: 'var(--foreground-on-page)' }}>
        {d.intro.open.greeting}
      </p>
      <div className="p-4">
        <Gauge />
      </div>
    </PanelFrame>
  )
}
