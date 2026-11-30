'use client'

import type { CSSProperties, ReactNode } from 'react'
import { d } from '@/lib/i18n'
import { Camera } from '../IntroStage'
import {
  CAMERA,
  EASE_OUT,
  MENU_FAR_PANEL_HEIGHT,
  MENU_FAR_TOP,
  MENU_MID_PANEL_HEIGHT,
  MENU_PAN_FROM_X,
  MENU_PAN_TO_X,
  MENU_PANEL_GAP,
  MENU_PANEL_WIDTH,
  MENU_PROFILE_PANEL_HEIGHT,
  MENU_TEXT_BOX,
} from '../introConfig'
import { BlurIn } from '../motion/BlurIn'
import { TapDot } from '../motion/TapDot'
import {
  BADGE_TAB_POINTS,
  BadgePanel,
  CHECKIN_MARKERS,
  CheckinPanel,
  InventoryPanel,
  MissionPanel,
  ProfilePanel,
  TodayPanel,
  type BadgeTabKey,
} from './menuPanels'
import type { SceneDefinition, SceneProps } from './openScenes'

/**
 * 메뉴 마디 ⑥~⑫(티켓 20261130_1843). 시간축은 상위 티켓 20261130_1514 스토리보드 «메뉴 (33초)» 표다(⑥ 4초, ⑦~⑪ 5초, ⑫ 4초).
 * 판 안 모습은 menuPanels가 그리고, 이 파일은 시각에 따른 상태와 큰 글자 자리만 정한다.
 * 큰 글자는 판 밖 레이어(--foreground-on-page)이고, 시각 값은 정본이 정한다.
 */

const bigText: CSSProperties = { color: 'var(--foreground-on-page)', lineHeight: 1.3 }
const FILL = { position: 'absolute', inset: 0 } as const
const BIG_CLASS = 'flex flex-col justify-center text-2xl font-extrabold whitespace-nowrap break-keep'
const PANEL_IN_AT = 60
const TEXT_AT = 500

// ── ⑥ 원경 패닝 (0–4초) ─────────────────────────────────────────────────────
const PAN_AT = 50
const PAN_MS = 3800
const LABEL_TOP = 6

const FAR_TABS = [
  { href: 'today', name: d.nav.today },
  { href: 'badges', name: d.nav.badges },
  { href: 'drops', name: d.nav.drops },
  { href: 'missions', name: d.nav.missions },
  { href: 'inventory', name: d.nav.inventory },
] as const

export function MenuScene6({ t: time, reduced }: SceneProps) {
  const shift = reduced || time >= PAN_AT ? MENU_PAN_TO_X : MENU_PAN_FROM_X
  const transition = reduced ? 'none' : `transform ${PAN_MS}ms ${EASE_OUT}`
  const h = MENU_FAR_PANEL_HEIGHT
  const slot = (i: number): CSSProperties => ({ position: 'absolute', left: i * (MENU_PANEL_WIDTH + MENU_PANEL_GAP), top: 0, width: MENU_PANEL_WIDTH })
  return (
    <div style={FILL}>
      <Camera distance="far" reduced={reduced}>
        <div style={{ position: 'absolute', left: 0, top: 0, transform: `translate(${shift}px, ${MENU_FAR_TOP / CAMERA.far.scale}px)`, transition }}>
          <div style={slot(0)}>
            <TodayPanel mode="menu" height={h} reduced={reduced} />
          </div>
          <div style={slot(1)}>
            <BadgePanel height={h} tab="activity" />
          </div>
          <div style={slot(2)}>
            <CheckinPanel height={h} reduced={reduced} pressedIndex={null} cardUp={false} />
          </div>
          <div style={slot(3)}>
            <MissionPanel height={h} reduced={reduced} shownCount={d.intro.menu.missions.length} step={0} />
          </div>
          <div style={slot(4)}>
            <InventoryPanel height={h} reduced={reduced} filled={false} flight="hidden" pressed={false} />
          </div>
        </div>
      </Camera>

      {/* 판 위쪽 탭 이름: 판과 같은 속도로 흐른다(판 밖 무대 글자) */}
      <div style={{ position: 'absolute', left: 0, top: 0, transform: `translateX(${CAMERA.far.x + CAMERA.far.scale * shift}px)`, transition }}>
        {FAR_TABS.map((tab, i) => (
          <span
            key={tab.href}
            className="absolute text-2xl font-bold whitespace-nowrap break-keep"
            style={{
              ...bigText,
              left: CAMERA.far.scale * (i * (MENU_PANEL_WIDTH + MENU_PANEL_GAP) + MENU_PANEL_WIDTH / 2),
              top: LABEL_TOP,
              transform: 'translateX(-50%)',
            }}
          >
            {tab.name}
          </span>
        ))}
      </div>
    </div>
  )
}

// ── ⑦~⑪ 중경: 왼쪽 판, 오른쪽 큰 글자(자리 고정) ───────────────────────────
interface MidStageProps {
  reduced: boolean
  time: number
  panel: ReactNode
  /** 손가락 점(판 좌표). 판 레이어 안에 놓인다 */
  dots?: ReactNode
  text: ReactNode
}

function MidStage({ reduced, time, panel, dots, text }: MidStageProps) {
  return (
    <div style={FILL}>
      <Camera distance="mid" reduced={reduced}>
        <BlurIn show={reduced || time >= PANEL_IN_AT} reduced={reduced}>
          {panel}
        </BlurIn>
        {dots}
      </Camera>
      <BlurIn
        show={reduced || time >= TEXT_AT}
        reduced={reduced}
        className={BIG_CLASS}
        style={{ ...bigText, position: 'absolute', top: 0, bottom: 0, ...MENU_TEXT_BOX }}
      >
        {text}
      </BlurIn>
    </div>
  )
}

// ⑦ 투데이
const S7_GAUGE_AT = 100
const S7_STATUS_AT = 350
const S7_SCROLL_AT = 1200

export function MenuScene7({ t: time, reduced }: SceneProps) {
  return (
    <MidStage
      reduced={reduced}
      time={time}
      panel={
        <TodayPanel
          mode="menu"
          height={MENU_MID_PANEL_HEIGHT}
          reduced={reduced}
          gaugeShown={reduced || time >= S7_GAUGE_AT}
          statusShown={reduced || time >= S7_STATUS_AT}
          scrolled={reduced || time >= S7_SCROLL_AT}
        />
      }
      text={d.intro.menu.todayBig}
    />
  )
}

// ⑧ 배지: 손가락 점이 탭 3개를 차례로 누른다(움직임 → 물건 → 장소). 탭 번호는 BADGE_TAB_POINTS 순서(액티비티·체크인·컬렉션)
const TAPS: readonly { tab: BadgeTabKey; point: number }[] = [
  { tab: 'activity', point: 0 },
  { tab: 'collection', point: 2 },
  { tab: 'checkin', point: 1 },
]
const S8_TAP_START = 800
const S8_TAP_STEP = 1200
const S8_TAP_MOVE = 600
const S8_DOT_OFFSET_Y = 120
const S8_LAST_DOT_STAY = 700
const WORD_DIM = 0.35
const WORD_FADE_MS = 300

const tapStart = (k: number) => S8_TAP_START + k * S8_TAP_STEP

export function MenuScene8({ t: time, reduced }: SceneProps) {
  const arrived = TAPS.filter((_, k) => time >= tapStart(k) + S8_TAP_MOVE).length - 1
  const active = reduced ? TAPS.length - 1 : arrived
  const tab = active < 0 ? 'activity' : TAPS[active].tab
  const words = d.intro.menu.badgeBigWords
  const dots = reduced
    ? null
    : TAPS.map((tap, k) => {
        const to = BADGE_TAB_POINTS[tap.point]
        const from = k === 0 ? { x: to.x, y: to.y + S8_DOT_OFFSET_Y } : BADGE_TAB_POINTS[TAPS[k - 1].point]
        const end = k < TAPS.length - 1 ? tapStart(k + 1) : tapStart(k) + S8_TAP_MOVE + S8_LAST_DOT_STAY
        const on = time >= tapStart(k) && time < end
        return <TapDot key={tap.tab} elapsedMs={on ? time - tapStart(k) : -1} from={from} to={to} moveMs={S8_TAP_MOVE} reduced={reduced} />
      })
  return (
    <MidStage
      reduced={reduced}
      time={time}
      panel={<BadgePanel height={MENU_MID_PANEL_HEIGHT} tab={tab} />}
      dots={dots}
      text={
        <span>
          {words.map((word, i) => (
            <span key={word}>
              {i > 0 && d.intro.menu.badgeBigSeparator}
              <span
                style={{
                  opacity: active < 0 || active === i ? 1 : WORD_DIM,
                  transition: reduced ? 'none' : `opacity ${WORD_FADE_MS}ms ${EASE_OUT}`,
                }}
              >
                {word}
              </span>
            </span>
          ))}
        </span>
      }
    />
  )
}

// ⑨ 체크인: 마커 하나를 누르면 장소 카드가 판 아래에서 올라온다
const S9_DOT_AT = 1000
const S9_DOT_MOVE = 900
const S9_DOT_OUT_AT = 3300
const S9_CARD_DELAY = 100
const S9_MARKER = 1
const S9_DOT_FROM = { x: CHECKIN_MARKERS[S9_MARKER].x + 80, y: CHECKIN_MARKERS[S9_MARKER].y + 120 }

export function MenuScene9({ t: time, reduced }: SceneProps) {
  const pressAt = S9_DOT_AT + S9_DOT_MOVE
  const pressed = reduced || time >= pressAt
  const cardUp = reduced || time >= pressAt + S9_CARD_DELAY
  return (
    <MidStage
      reduced={reduced}
      time={time}
      panel={<CheckinPanel height={MENU_MID_PANEL_HEIGHT} reduced={reduced} pressedIndex={pressed ? S9_MARKER : null} cardUp={cardUp} />}
      dots={
        reduced ? null : (
          <TapDot
            elapsedMs={time >= S9_DOT_OUT_AT ? -1 : time - S9_DOT_AT}
            from={S9_DOT_FROM}
            to={CHECKIN_MARKERS[S9_MARKER]}
            moveMs={S9_DOT_MOVE}
            reduced={reduced}
          />
        )
      }
      text={d.intro.menu.checkinBigLines.map((line) => (
        <span key={line}>{line}</span>
      ))}
    />
  )
}

// ⑩ 미션: 카드가 차례로 나오고 목록이 위로 한 칸씩 넘어간다
const S10_FIRST_AT = 100
const S10_STEP_MS = 250
const S10_SCROLL_1_AT = 2000
const S10_SCROLL_2_AT = 3500

export function MenuScene10({ t: time, reduced }: SceneProps) {
  const count = d.intro.menu.missions.length
  const shownCount = reduced ? count : Math.max(0, Math.min(count, Math.floor((time - S10_FIRST_AT) / S10_STEP_MS) + 1))
  const step = reduced ? 2 : time >= S10_SCROLL_2_AT ? 2 : time >= S10_SCROLL_1_AT ? 1 : 0
  return (
    <MidStage
      reduced={reduced}
      time={time}
      panel={<MissionPanel height={MENU_MID_PANEL_HEIGHT} reduced={reduced} shownCount={shownCount} step={step} />}
      text={d.intro.menu.missionBigLines.map((line) => (
        <span key={line}>{line}</span>
      ))}
    />
  )
}

// ⑪ 인벤토리: 빈 칸을 누르면 배지가 날아와 꽂히고 «n/n»이 오른다
const S11_SLOT_POINT = { x: 215, y: 190 } // 판 좌표: 빈 칸 가운데(윗줄 56 + 여백 16 + 진행 바 줄 28 + 간격 12 + 칸 높이 절반)
const S11_DOT_AT = 300
const S11_DOT_MOVE = 700
const S11_DOT_OUT_AT = 2300
const S11_DOT_FROM = { x: S11_SLOT_POINT.x + 110, y: S11_SLOT_POINT.y + 130 }
const S11_FLY_AT = S11_DOT_AT + S11_DOT_MOVE
const S11_FLY_GO_AT = S11_FLY_AT + 100
const S11_LAND_AT = S11_FLY_GO_AT + 700
const S11_PRESS_MS = 120

export function MenuScene11({ t: time, reduced }: SceneProps) {
  const filled = reduced || time >= S11_LAND_AT
  const flight = time >= S11_FLY_GO_AT ? 'to' : time >= S11_FLY_AT ? 'from' : 'hidden'
  const pressed = !reduced && time >= S11_LAND_AT && time < S11_LAND_AT + S11_PRESS_MS
  return (
    <MidStage
      reduced={reduced}
      time={time}
      panel={<InventoryPanel height={MENU_MID_PANEL_HEIGHT} reduced={reduced} filled={filled} flight={flight} pressed={pressed} />}
      dots={
        reduced ? null : (
          <TapDot
            elapsedMs={time >= S11_DOT_OUT_AT ? -1 : time - S11_DOT_AT}
            from={S11_DOT_FROM}
            to={S11_SLOT_POINT}
            moveMs={S11_DOT_MOVE}
            reduced={reduced}
          />
        )
      }
      text={d.intro.menu.inventoryBig}
    />
  )
}

// ⑫ 프로필(근경): 카메라가 판 위쪽 프로필 줄로 확대된다
const S12_ZOOM_AT = 300
const S12_TEXT_AT = 1200
const S12_TEXT_TOP = 306

export function MenuScene12({ t: time, reduced }: SceneProps) {
  const near = reduced || time >= S12_ZOOM_AT
  return (
    <div style={FILL}>
      <Camera distance={near ? 'near' : 'mid'} reduced={reduced}>
        <ProfilePanel height={MENU_PROFILE_PANEL_HEIGHT} />
      </Camera>
      <BlurIn
        show={reduced || time >= S12_TEXT_AT}
        reduced={reduced}
        className="flex justify-center text-2xl font-extrabold whitespace-nowrap break-keep"
        style={{ ...bigText, position: 'absolute', left: 0, right: 0, top: S12_TEXT_TOP }}
      >
        {d.intro.menu.profileBig}
      </BlurIn>
    </div>
  )
}

/** 마디 ⑥ 4초 + ⑦~⑪ 각 5초 + ⑫ 4초 */
export const MENU_SCENES: readonly SceneDefinition[] = [
  { id: 'menu-1', chapterId: 'menu', durationMs: 4000, Component: MenuScene6 },
  { id: 'menu-2', chapterId: 'menu', durationMs: 5000, Component: MenuScene7 },
  { id: 'menu-3', chapterId: 'menu', durationMs: 5000, Component: MenuScene8 },
  { id: 'menu-4', chapterId: 'menu', durationMs: 5000, Component: MenuScene9 },
  { id: 'menu-5', chapterId: 'menu', durationMs: 5000, Component: MenuScene10 },
  { id: 'menu-6', chapterId: 'menu', durationMs: 5000, Component: MenuScene11 },
  { id: 'menu-7', chapterId: 'menu', durationMs: 4000, Component: MenuScene12 },
]
