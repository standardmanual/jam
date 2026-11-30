'use client'

import type { CSSProperties, ReactNode } from 'react'
import { d } from '@/lib/i18n'
import { captureAspect, firstAvailable, targetRatio, type CaptureId, type CaptureTargetName } from '@/lib/introCapture/captureMeta'
import { captureView, type CaptureView } from '@/lib/introCapture/captureView'
import { Camera } from '../IntroStage'
import {
  CAMERA,
  EASE_OUT,
  MENU_CAPTURE_ANCHOR,
  MENU_CAPTURE_SCROLL_MS,
  MENU_CAPTURE_ZOOM,
  MENU_FAR_PANEL_HEIGHT,
  MENU_FAR_TOP,
  MENU_MID_PANEL_HEIGHT,
  MENU_NEAR_CENTER_X,
  MENU_PAN_FROM_X,
  MENU_PAN_TO_X,
  MENU_PANEL_GAP,
  MENU_PANEL_WIDTH,
  MENU_PROFILE_CAPTURE_ANCHOR,
  MENU_PROFILE_PANEL_HEIGHT,
  MENU_TEXT_BOX,
} from '../introConfig'
import { BlurIn } from '../motion/BlurIn'
import { TapDot } from '../motion/TapDot'
import { CapturePanel } from './CapturePanel'
import type { SceneDefinition, SceneProps } from './openScenes'

/**
 * 메뉴 마디 ⑥~⑫(티켓 20261130_1843, 판 내용은 실제 화면 캡처로 교체 — 티켓 20261201_0030 C-2).
 * 시간축은 상위 티켓 20261130_1514 스토리보드 «메뉴 (33초)» 표다(⑥ 4초, ⑦~⑪ 5초, ⑫ 4초).
 * 판은 캡처 이미지(`public/intro/captures`)와 그 좌표(`targets.meta.json`)로 그리고, 이 파일은 시각에 따른 상태·점·확대 중심·큰 글자 자리만 정한다.
 * 점과 확대 중심은 손으로 맞추지 않고 meta 비율 좌표에서 계산한다. 캡처가 없으면 글자 없는 빈 판 틀과 판 가운데 좌표로 물러선다.
 * 큰 글자는 판 밖 레이어(--foreground-on-page)이고, 시각 값은 정본이 정한다.
 */

const bigText: CSSProperties = { color: 'var(--foreground-on-page)', lineHeight: 1.3 }
const FILL = { position: 'absolute', inset: 0 } as const
const BIG_CLASS = 'flex flex-col justify-center text-2xl font-extrabold whitespace-nowrap break-keep'
const PANEL_IN_AT = 60
const TEXT_AT = 500

/** 중경 판 창(⑦~⑪)의 캡처 위치. focus 대상이 anchor 자리에 오고, 대상이 없으면 위쪽 가운데에 붙는다 */
function midView(id: CaptureId | null, focus: { id: CaptureId; name: CaptureTargetName } | null, scrollY = 0): CaptureView {
  return captureView({
    winW: MENU_PANEL_WIDTH,
    winH: MENU_MID_PANEL_HEIGHT,
    aspect: captureAspect(id ?? 'today'),
    zoom: MENU_CAPTURE_ZOOM,
    focus: focus ? targetRatio(focus.id, focus.name) : { x: 0.5, y: 0 },
    anchor: focus ? MENU_CAPTURE_ANCHOR : { x: 0.5, y: 0 },
    scrollY,
  })
}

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
  const h = MENU_FAR_PANEL_HEIGHT
  const slot = (i: number): CSSProperties => ({ position: 'absolute', left: i * (MENU_PANEL_WIDTH + MENU_PANEL_GAP), top: 0, width: MENU_PANEL_WIDTH })
  return (
    <div style={FILL}>
      <Camera distance="far" reduced={reduced}>
        <div style={{ position: 'absolute', left: 0, top: 0, transform: `translate(${shift}px, ${MENU_FAR_TOP / CAMERA.far.scale}px)`, transition }}>
          {FAR_TABS.map((tab, i) => {
            const view = captureView({
              winW: MENU_PANEL_WIDTH,
              winH: h,
              aspect: captureAspect(tab.capture),
              zoom: 1,
              focus: { x: 0.5, y: 0 },
              anchor: { x: 0.5, y: 0 },
            })
            return (
              <div key={tab.href} style={slot(i)}>
                <CapturePanel width={MENU_PANEL_WIDTH} height={h} layers={[{ id: firstAvailable([tab.capture]), visible: true }]} view={view} reduced={reduced} />
              </div>
            )
          })}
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

const midPanel = (layers: { id: CaptureId | null; visible: boolean }[], view: CaptureView, reduced: boolean, moveMs?: number) => (
  <CapturePanel width={MENU_PANEL_WIDTH} height={MENU_MID_PANEL_HEIGHT} layers={layers} view={view} reduced={reduced} moveMs={moveMs} />
)

// ⑦ 투데이: 긴 캡처가 위로 넘어간다
const S7_SCROLL_AT = 1200

export function MenuScene7({ t: time, reduced }: SceneProps) {
  const id = firstAvailable(['today-full', 'today'])
  const maxScroll = midView(id, null).maxScroll
  const view = midView(id, null, reduced || time >= S7_SCROLL_AT ? maxScroll : 0)
  return <MidStage reduced={reduced} time={time} panel={midPanel([{ id, visible: true }], view, reduced)} text={d.intro.menu.todayBig} />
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
  // 확대 중심은 가운데 탭(컬렉션)이다. 세 탭이 모두 창 안에 들어온다
  const view = midView('badges-collection', { id: 'badges-collection', name: 'badgesTab.collection' })
  const points = TAPS.map((tap) => view.at(targetRatio(tap.capture, tap.target)))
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
      panel={midPanel(
        TAPS.map((tap, k) => ({ id: firstAvailable([tap.capture]), visible: k === shown })),
        view,
        reduced,
      )}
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
  const view = midView('checkin-map', { id: 'checkin-map', name: 'checkinMarker' })
  const to = view.at(targetRatio('checkin-map', 'checkinMarker'))
  return (
    <MidStage
      reduced={reduced}
      time={time}
      panel={midPanel(
        [
          { id: firstAvailable(['checkin-map']), visible: !cardUp },
          { id: firstAvailable(['checkin-card']), visible: cardUp },
        ],
        view,
        reduced,
      )}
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
        <span key={line}>{line}</span>
      ))}
    />
  )
}

// ⑩ 미션: 긴 목록 캡처가 위로 두 번 넘어간다
const S10_SCROLL_1_AT = 2000
const S10_SCROLL_2_AT = 3500

export function MenuScene10({ t: time, reduced }: SceneProps) {
  const id = firstAvailable(['missions-full', 'missions'])
  const maxScroll = midView(id, null).maxScroll
  const step = reduced ? 2 : time >= S10_SCROLL_2_AT ? 2 : time >= S10_SCROLL_1_AT ? 1 : 0
  const view = midView(id, null, (maxScroll * step) / 2)
  return (
    <MidStage
      reduced={reduced}
      time={time}
      panel={midPanel([{ id, visible: true }], view, reduced, MENU_CAPTURE_SCROLL_MS / 2)}
      text={d.intro.menu.missionBigLines.map((line) => (
        <span key={line}>{line}</span>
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
  const view = midView('inventory-empty', { id: 'inventory-empty', name: 'inventoryEmptySlot' })
  const to = view.at(targetRatio('inventory-empty', 'inventoryEmptySlot'))
  return (
    <MidStage
      reduced={reduced}
      time={time}
      panel={midPanel(
        [
          { id: firstAvailable(['inventory-empty']), visible: !filled },
          { id: firstAvailable(['inventory-filled']), visible: filled },
        ],
        view,
        reduced,
      )}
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
      text={d.intro.menu.inventoryBig}
    />
  )
}

// ⑫ 프로필(근경): 카메라가 «트라이브 · 챕터 N» 줄로 확대된다. 줄이 무대 가운데(MENU_NEAR_CENTER_X)에 오도록 캡처를 옮긴다
const S12_ZOOM_AT = 300
const S12_TEXT_AT = 1200
const S12_TEXT_TOP = 306

export function MenuScene12({ t: time, reduced }: SceneProps) {
  const near = reduced || time >= S12_ZOOM_AT
  const winW = MENU_PANEL_WIDTH
  const view = captureView({
    winW,
    winH: MENU_PROFILE_PANEL_HEIGHT,
    aspect: captureAspect('profile'),
    zoom: 1,
    focus: targetRatio('profile', 'profileTribeLine'),
    anchor: MENU_PROFILE_CAPTURE_ANCHOR,
    clamp: false,
  })
  return (
    <div style={FILL}>
      <Camera distance={near ? 'near' : 'mid'} reduced={reduced}>
        <div style={{ position: 'absolute', left: MENU_NEAR_CENTER_X - winW * MENU_PROFILE_CAPTURE_ANCHOR.x, top: 0, width: winW }}>
          <CapturePanel width={winW} height={MENU_PROFILE_PANEL_HEIGHT} layers={[{ id: firstAvailable(['profile']), visible: true }]} view={view} reduced={reduced} />
        </div>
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
