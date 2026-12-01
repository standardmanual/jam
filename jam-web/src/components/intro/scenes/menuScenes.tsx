'use client'

import type { ReactNode } from 'react'
import { d } from '@/lib/i18n'
import { firstAvailable, targetRatio, type CaptureId, type CaptureTargetName } from '@/lib/introCapture/captureMeta'
import type { CaptureView } from '@/lib/introCapture/captureView'
import {
  EASE_OUT,
  MENU_CAPTURE_SCROLL_MS,
  MENU_FAR_GAP,
  MENU_FAR_SCALE,
  MENU_FAR_TOP,
  MENU_PAN_FROM_X,
  MENU_PAN_TO_X,
  PHONE_WIDTH,
} from '../introConfig'
import { BlurIn } from '../motion/BlurIn'
import { EmphasisText } from '../motion/emphasis'
import { TapDot } from '../motion/TapDot'
import { CapturePanel, type CaptureLayer } from './CapturePanel'
import type { SceneDefinition, SceneProps } from './openScenes'
import { BIG_CLASS, DOT_MOVE, FILL, PANEL_IN_AT, PhoneSlot, bigText, phoneView, screenPoint, textBoxStyle, type PhoneSide } from './sceneKit'

/**
 * 메뉴 마디 ⑥~⑫(티켓 20261130_1843, 판 내용은 실제 화면 캡처로 교체 — 티켓 20261201_0030 C-2, 폰 목업 — 티켓 20261201_1850 C-7).
 * 시간축은 상위 티켓 20261130_1514 스토리보드 «메뉴 (33초)» 표다(⑥ 4초, ⑦~⑪ 5초, ⑫ 4초).
 * 서비스 화면은 폰 목업 안에 캡처 한 장을 폭 100%로 통째로 놓는다. 이 파일은 시각에 따른 상태·점·큰 글자 자리만 정한다.
 * ⑥ 원경은 폰 다섯 대를 줄여 옆으로 흘리고, ⑦~⑫는 같은 자리(왼쪽)의 폰 한 대 안에서 캡처만 바뀐다. 큰 글자는 폰 반대편(오른쪽)이다.
 * 점은 손으로 맞추지 않고 meta 비율 좌표에서 계산한다. 캡처가 없으면 글자 없는 빈 폰 화면과 화면 가운데 좌표로 물러선다.
 * 큰 글자는 판 밖 레이어(--foreground-on-page)이고, 시각 값은 정본이 정한다.
 */

const TEXT_AT = 500
/** ⑦~⑫ 폰 자리(고정) */
const SIDE: PhoneSide = 'left'

// ── ⑥ 원경 패닝 (0–4초) ─────────────────────────────────────────────────────
const PAN_AT = 50
const PAN_MS = 3800
const LABEL_TOP = 6

const FAR_TABS = [
  { href: 'today', name: d.nav.today, capture: 'today' },
  { href: 'badges', name: d.nav.badges, capture: 'badges-activity' },
  { href: 'drops', name: d.nav.drops, capture: 'checkin-map' },
  { href: 'missions', name: d.nav.missions, capture: 'missions' },
  { href: 'inventory', name: d.nav.inventory, capture: 'inventory-empty' },
] as const satisfies readonly { href: string; name: string; capture: CaptureId }[]

export function MenuScene6({ t: time, reduced }: SceneProps) {
  const shift = reduced || time >= PAN_AT ? MENU_PAN_TO_X : MENU_PAN_FROM_X
  const transition = reduced ? 'none' : `transform ${PAN_MS}ms ${EASE_OUT}`
  // 폰 사이 간격은 줄이기 전 폰 px이고, 한 줄 전체를 MENU_FAR_SCALE로 줄인다(폰 전체를 줄이는 패닝 — 잘림 연출이 아니다)
  const step = PHONE_WIDTH + MENU_FAR_GAP
  return (
    <div style={FILL}>
      <div style={{ position: 'absolute', left: 0, top: MENU_FAR_TOP, transformOrigin: '0 0', transform: `translate(${shift}px, 0px) scale(${MENU_FAR_SCALE})`, transition }}>
        {FAR_TABS.map((tab, i) => (
          <div key={tab.href} style={{ position: 'absolute', left: i * step, top: 0 }}>
            <CapturePanel layers={[{ id: firstAvailable([tab.capture]), visible: true }]} view={phoneView([tab.capture])} reduced={reduced} />
          </div>
        ))}
      </div>

      {/* 폰 위쪽 탭 이름: 폰과 같은 속도로 흐른다(판 밖 무대 글자) */}
      <div style={{ position: 'absolute', left: 0, top: 0, transform: `translateX(${shift}px)`, transition }}>
        {FAR_TABS.map((tab, i) => (
          <span
            key={tab.href}
            className="absolute text-2xl font-bold whitespace-nowrap break-keep"
            style={{ ...bigText, left: MENU_FAR_SCALE * (i * step + PHONE_WIDTH / 2), top: LABEL_TOP, transform: 'translateX(-50%)' }}
          >
            {tab.name}
          </span>
        ))}
      </div>
    </div>
  )
}

// ── ⑦~⑪ 중경: 왼쪽 폰, 오른쪽 큰 글자(자리 고정) ───────────────────────────
interface MidStageProps {
  reduced: boolean
  time: number
  layers: readonly CaptureLayer[]
  view: CaptureView
  moveMs?: number
  /** 손가락 점(무대 좌표) */
  dots?: ReactNode
  text: ReactNode
}

function MidStage({ reduced, time, layers, view, moveMs, dots, text }: MidStageProps) {
  return (
    <div style={FILL}>
      <PhoneSlot side={SIDE} show={reduced || time >= PANEL_IN_AT} reduced={reduced} layers={layers} view={view} moveMs={moveMs} />
      {dots}
      <BlurIn show={reduced || time >= TEXT_AT} reduced={reduced} className={BIG_CLASS} style={textBoxStyle(SIDE)}>
        {text}
      </BlurIn>
    </div>
  )
}

// ⑦ 투데이: 긴 캡처가 위로 넘어간다
const S7_SCROLL_AT = 1200

export function MenuScene7({ t: time, reduced }: SceneProps) {
  const ids = ['today-full', 'today'] as const
  const id = firstAvailable(ids)
  const view = phoneView(ids, reduced || time >= S7_SCROLL_AT ? phoneView(ids).maxScroll : 0)
  return <MidStage reduced={reduced} time={time} layers={[{ id, visible: true }]} view={view} text={<EmphasisText text={d.intro.menu.todayBig} />} />
}

// ⑧ 배지: 손가락 점이 탭 3개를 차례로 누른다(움직임 → 물건 → 장소). 탭마다 그 탭이 선택된 캡처로 바뀌어 끼워진다
const TAPS = [
  { tab: 'activity', capture: 'badges-activity', target: 'badgesTab.activity' },
  { tab: 'collection', capture: 'badges-collection', target: 'badgesTab.collection' },
  { tab: 'checkin', capture: 'badges-checkin', target: 'badgesTab.checkin' },
] as const satisfies readonly { tab: string; capture: CaptureId; target: CaptureTargetName }[]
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
  const words = d.intro.menu.badgeBigWords
  const view = phoneView(['badges-collection'])
  const points = TAPS.map((tap) => screenPoint(SIDE, view, targetRatio(tap.capture, tap.target)))
  const dots = reduced
    ? null
    : TAPS.map((tap, k) => {
        const to = points[k]
        const from = k === 0 ? { x: to.x, y: to.y + S8_DOT_OFFSET_Y } : points[k - 1]
        const end = k < TAPS.length - 1 ? tapStart(k + 1) : tapStart(k) + S8_TAP_MOVE + S8_LAST_DOT_STAY
        const on = time >= tapStart(k) && time < end
        return <TapDot key={tap.tab} elapsedMs={on ? time - tapStart(k) : -1} from={from} to={to} moveMs={S8_TAP_MOVE} reduced={reduced} />
      })
  const shown = Math.max(0, active)
  return (
    <MidStage
      reduced={reduced}
      time={time}
      layers={TAPS.map((tap, k) => ({ id: firstAvailable([tap.capture]), visible: k === shown }))}
      view={view}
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

// ⑨ 체크인: 마커 하나를 누르면 장소 카드가 올라온 캡처로 바뀌어 끼워진다
const S9_DOT_AT = 1000
const S9_DOT_MOVE = 900
const S9_DOT_OUT_AT = 3300
const S9_CARD_DELAY = 100
const S9_DOT_FROM_OFFSET = { x: 80, y: 120 }

export function MenuScene9({ t: time, reduced }: SceneProps) {
  const pressAt = S9_DOT_AT + S9_DOT_MOVE
  const cardUp = reduced || time >= pressAt + S9_CARD_DELAY
  const view = phoneView(['checkin-map'])
  const to = screenPoint(SIDE, view, targetRatio('checkin-map', 'checkinMarker'))
  return (
    <MidStage
      reduced={reduced}
      time={time}
      layers={[
        { id: firstAvailable(['checkin-map']), visible: !cardUp },
        { id: firstAvailable(['checkin-card']), visible: cardUp },
      ]}
      view={view}
      dots={
        reduced ? null : (
          <TapDot
            elapsedMs={time >= S9_DOT_OUT_AT ? -1 : time - S9_DOT_AT}
            from={{ x: to.x + S9_DOT_FROM_OFFSET.x, y: to.y + S9_DOT_FROM_OFFSET.y }}
            to={to}
            moveMs={S9_DOT_MOVE}
            reduced={reduced}
          />
        )
      }
      text={d.intro.menu.checkinBigLines.map((line) => (
        <span key={line}>
          <EmphasisText text={line} />
        </span>
      ))}
    />
  )
}

// ⑩ 미션: 긴 목록 캡처가 위로 두 번 넘어간다
const S10_SCROLL_1_AT = 2000
const S10_SCROLL_2_AT = 3500

export function MenuScene10({ t: time, reduced }: SceneProps) {
  const ids = ['missions-full', 'missions'] as const
  const id = firstAvailable(ids)
  const step = reduced ? 2 : time >= S10_SCROLL_2_AT ? 2 : time >= S10_SCROLL_1_AT ? 1 : 0
  const view = phoneView(ids, (phoneView(ids).maxScroll * step) / 2)
  return (
    <MidStage
      reduced={reduced}
      time={time}
      layers={[{ id, visible: true }]}
      view={view}
      moveMs={MENU_CAPTURE_SCROLL_MS / 2}
      text={d.intro.menu.missionBigLines.map((line) => (
        <span key={line}>
          <EmphasisText text={line} />
        </span>
      ))}
    />
  )
}

// ⑪ 인벤토리: 빈 칸을 누르면 그 칸이 채워진 캡처로 바뀌어 끼워진다(«n/n»이 1 오른 상태)
const S11_DOT_AT = 300
const S11_DOT_MOVE = 700
const S11_DOT_OUT_AT = 2300
const S11_DOT_FROM_OFFSET = { x: 110, y: 130 }
const S11_FILL_AT = S11_DOT_AT + S11_DOT_MOVE + 200

export function MenuScene11({ t: time, reduced }: SceneProps) {
  const filled = reduced || time >= S11_FILL_AT
  const view = phoneView(['inventory-empty'])
  const to = screenPoint(SIDE, view, targetRatio('inventory-empty', 'inventoryEmptySlot'))
  return (
    <MidStage
      reduced={reduced}
      time={time}
      layers={[
        { id: firstAvailable(['inventory-empty']), visible: !filled },
        { id: firstAvailable(['inventory-filled']), visible: filled },
      ]}
      view={view}
      dots={
        reduced ? null : (
          <TapDot
            elapsedMs={time >= S11_DOT_OUT_AT ? -1 : time - S11_DOT_AT}
            from={{ x: to.x + S11_DOT_FROM_OFFSET.x, y: to.y + S11_DOT_FROM_OFFSET.y }}
            to={to}
            moveMs={S11_DOT_MOVE}
            reduced={reduced}
          />
        )
      }
      text={<EmphasisText text={d.intro.menu.inventoryBig} />}
    />
  )
}

// ⑫ 프로필: 같은 폰에서 손가락 점이 «트라이브 · 챕터 N» 줄 위에 놓인다
const S12_DOT_AT = 600

export function MenuScene12({ t: time, reduced }: SceneProps) {
  const view = phoneView(['profile'])
  const to = screenPoint(SIDE, view, targetRatio('profile', 'profileTribeLine'))
  return (
    <MidStage
      reduced={reduced}
      time={time}
      layers={[{ id: firstAvailable(['profile']), visible: true }]}
      view={view}
      dots={reduced ? null : <TapDot elapsedMs={time - S12_DOT_AT} from={{ x: to.x + 20, y: to.y + 120 }} to={to} moveMs={DOT_MOVE} reduced={reduced} />}
      text={<EmphasisText text={d.intro.menu.profileBig} />}
    />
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
