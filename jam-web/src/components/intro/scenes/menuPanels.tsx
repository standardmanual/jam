'use client'

import type { CSSProperties, ReactNode } from 'react'
import Image from 'next/image'
import { d, t } from '@/lib/i18n'
import Button from '@/components/ui/Button'
import ChapterGaugeCard from '@/components/ui/ChapterGaugeCard'
import { LabelChip } from '@/components/ui/LabelChip'
import { ListRow } from '@/components/ui/ListRow'
import { RarityBadge } from '@/components/ui/RarityBadge'
import { TabBarStatic } from '@/components/ui/TabBar'
import { TopNavBar } from '@/components/ui/TopNavBar'
import {
  EASE_OUT,
  PANEL_HEIGHT,
  SCENARIO_PRESS_MS,
  SCENARIO_PRESS_SCALE,
} from '../introConfig'
import {
  DEMO_CHAPTER,
  DEMO_MENU_BADGES,
} from '../demoData'
import { BlurIn } from '../motion/BlurIn'

/**
 * 오픈 마디 ②가 쓰는 판(서비스 화면) 조립 (티켓 20261130_1843). 메뉴·시나리오 D·B의 판은 실제 화면 캡처로 바뀌어 여기서 지웠다(티켓 20261201_0030·0201).
 * 판 틀 모서리 클래스(PANEL_FRAME_CLASS·frameStyle)는 캡처 판(CapturePanel)도 쓴다.
 * 정본·표시 전용 컴포넌트를 배치만 한다. 판 안은 눌리지 않는다(inert·pointer-events none·aria-hidden).
 * 시각 값은 정본이 정하고, 이 파일은 위치·크기·간격·opacity·transform·transition만 쓴다.
 */


// ── 판 안 배치 값(판 좌표) ──────────────────────────────────────────────────
const STATUS_ROW_HEIGHT = 80
/** 오늘 현황이 위로 밀리는 거리(두 줄) */
const STATUS_SCROLL_PX = STATUS_ROW_HEIGHT * 2
const STATUS_SCROLL_MS = 3000
/** 판 틀 모서리 클래스. 캡처 판(CapturePanel)도 같은 값을 쓴다 */
export const PANEL_FRAME_CLASS = 'relative overflow-hidden rounded-2xl'

export const frameStyle = (height: number): CSSProperties =>
  ({ width: '100%', height, background: 'var(--background)', '--topnav-safe-top': '0px', pointerEvents: 'none' }) as CSSProperties

interface PanelFrameProps {
  height: number
  /** 아래 탭바에서 켤 탭. 없으면 탭바를 그리지 않는다 */
  activeHref?: string
  /** 없으면 윗줄을 그리지 않는다(윗줄이 무대 밖에 걸린 가까운 장면용) */
  nav?: { title?: string; logo?: ReactNode; centerSlot?: ReactNode }
  children: ReactNode
}

/** 판 틀: 윗줄(TopNavBar) · 내용 · 아래 탭바(TabBarStatic). 내용이 넘치면 잘린다 */
function PanelFrame({ height, activeHref, nav, children }: PanelFrameProps) {
  return (
    <div data-page-base="" aria-hidden="true" inert className={`${PANEL_FRAME_CLASS} flex flex-col`} style={frameStyle(height)}>
      {nav && <TopNavBar showBack={false} {...nav} headerStyle={{ position: 'relative' }} />}
      <div className="relative min-h-0 flex-1 overflow-hidden">{children}</div>
      {activeHref && (
        <div className="flex shrink-0 justify-center px-4 py-2">
          <TabBarStatic activeHref={activeHref} />
        </div>
      )}
    </div>
  )
}

/** 눌림 한 번: 대상이 줄었다가 돌아온다(시간은 introConfig) */
function pressStyle(pressed: boolean, reduced = false): CSSProperties {
  return {
    transform: `scale(${pressed ? SCENARIO_PRESS_SCALE : 1})`,
    transition: reduced ? 'none' : `transform ${SCENARIO_PRESS_MS}ms ${EASE_OUT}`,
  }
}

interface SyncPillProps {
  /** 동기화가 진행 중인가(버튼 안 진행 표시) */
  loading?: boolean
  /** 눌리는 순간 */
  pressed?: boolean
  reduced?: boolean
}

export function SyncPill({ loading = false, pressed = false, reduced = false }: SyncPillProps) {
  return (
    <Button size="sm" tabIndex={-1} aria-hidden="true" loading={loading} style={{ pointerEvents: 'none', minHeight: 36, ...pressStyle(pressed, reduced) }}>
      {d.today.syncButton}
    </Button>
  )
}

export function BadgeThumb({ src, size }: { src: string; size: number }) {
  return <Image src={src} alt="" width={size} height={size} unoptimized style={{ width: size, height: size, objectFit: 'contain' }} />
}

const logoMark = <span aria-hidden="true" className="jam-logo-mark block h-6 bg-foreground-on-page" />

interface GaugeValue {
  tribeName: string
  chapterNo: number
  filled: number
  required: number
}

/** 챕터 게이지 카드(정본 ChapterGaugeCard) 래퍼. 값을 넘기지 않으면 오픈·메뉴 마디의 기본 값이다 */
export function Gauge({ value = DEMO_CHAPTER }: { value?: GaugeValue }) {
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

interface TodayPanelProps {
  height?: number
  /** open = 오픈 ②의 인사말 판, menu = 메뉴 ⑥⑦의 게이지·오늘 현황 판 */
  mode?: 'open' | 'menu'
  reduced?: boolean
  gaugeShown?: boolean
  statusShown?: boolean
  /** 오늘 현황이 위로 밀렸는가 */
  scrolled?: boolean
  /** 윗줄 동기화 알약: 눌리는 순간·진행 중(시나리오 D ⑭) */
  syncPressed?: boolean
  syncLoading?: boolean
}

/** 투데이 판. 오픈 ②와 메뉴 ⑥⑦이 같이 쓴다 */
export function TodayPanel({
  height = PANEL_HEIGHT,
  mode = 'open',
  reduced = false,
  gaugeShown = true,
  statusShown = true,
  scrolled = false,
  syncPressed = false,
  syncLoading = false,
}: TodayPanelProps) {
  const nav = { logo: logoMark, centerSlot: <SyncPill pressed={syncPressed} loading={syncLoading} reduced={reduced} /> }
  if (mode === 'open') {
    return (
      <PanelFrame height={height} nav={nav}>
        <p className="m-0 p-4 text-xl font-extrabold break-keep" style={{ color: 'var(--foreground-on-page)' }}>
          {d.intro.open.greeting}
        </p>
        <div className="p-4">
          <Gauge />
        </div>
      </PanelFrame>
    )
  }
  return (
    <PanelFrame height={height} activeHref="/" nav={nav}>
      <div className="flex h-full flex-col">
        <BlurIn show={gaugeShown} reduced={reduced} className="shrink-0 p-4">
          <Gauge />
        </BlurIn>
        <BlurIn show={statusShown} reduced={reduced} className="relative min-h-0 flex-1 overflow-hidden px-4">
          <LabelChip>{d.intro.menu.statusLabel}</LabelChip>
          <div
            style={{
              transform: `translateY(${scrolled ? -STATUS_SCROLL_PX : 0}px)`,
              transition: reduced ? 'none' : `transform ${STATUS_SCROLL_MS}ms ${EASE_OUT}`,
            }}
          >
            {d.intro.menu.statusRows.map((row, i) => (
              <div key={row.id} style={{ height: STATUS_ROW_HEIGHT }}>
                <ListRow
                  tone="flat"
                  separator={i < d.intro.menu.statusRows.length - 1}
                  lead={<BadgeThumb src={DEMO_MENU_BADGES[i].imageUrl} size={48} />}
                  title={row.text}
                  chips={row.rarity ? <RarityBadge rarity={row.rarity} size="row" /> : undefined}
                />
              </div>
            ))}
          </div>
        </BlurIn>
      </div>
    </PanelFrame>
  )
}
