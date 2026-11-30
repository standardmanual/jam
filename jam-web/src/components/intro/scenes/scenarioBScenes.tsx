'use client'

import type { CSSProperties } from 'react'
import { d } from '@/lib/i18n'
import CollectionGridCard from '@/components/ui/CollectionGridCard'
import { NameCursor } from '@/components/ui/NameCursor'
import { Camera } from '../IntroStage'
import {
  CAMERA,
  EASE_OUT,
  MENU_FAR_PANEL_HEIGHT,
  MENU_FAR_TOP,
  MENU_MID_PANEL_HEIGHT,
  SCENARIO_B_CARD_TARGET,
  SCENARIO_B_CARD_ZOOM,
  SCENARIO_B_COMPLETE_BOX,
  SCENARIO_B_DETAIL_HEIGHT,
  SCENARIO_B_DETAIL_LEFT,
  SCENARIO_B_DETAIL_SCALE,
  SCENARIO_B_DETAIL_TOP,
  SCENARIO_B_DETAIL_WIDTH,
  SCENARIO_B_LABEL_FONT,
  SCENARIO_B_LABEL_GAP,
  SCENARIO_B_LABEL_LINE,
  SCENARIO_B_MAP_WIDTH,
  SCENARIO_B_PAN_EASE,
  SCENARIO_B_PAN_FROM_X,
  SCENARIO_B_PAN_MS,
  SCENARIO_B_PAN_TO_X,
  SCENARIO_B_PIN_RADIUS,
  SCENARIO_B_TEXT_BOX,
  SCENARIO_BIG_LEFT,
  SCENARIO_GAUGE_BOX,
} from '../introConfig'
import { DEMO_CHAPTER, DEMO_CHAPTER_RISEN, DEMO_MAP_PINS, DEMO_SLOT_IMAGES } from '../demoData'
import { BlurIn } from '../motion/BlurIn'
import { ImageSlot } from '../motion/ImageSlot'
import { WordSwap } from '../motion/WordSwap'
import { BadgeThumb, CHECKIN_MARKERS, CheckinPanel, CollectionDetailPanel, Gauge } from './menuPanels'
import type { SceneDefinition, SceneProps } from './openScenes'
import { BIG_CLASS, DOT_START_Y, Dot, FILL, PRESS_HOLD_MS, Rise, bigText, within, zoomStyle, type Point } from './sceneKit'

/**
 * 시나리오 B 마디 ⑰~⑳(티켓 20261130_2217). 시간축은 상위 티켓 20261130_1514 스토리보드 «B. 도시에 흩어진 9조각» 표다(⑰ 8초, ⑱ 11초, ⑲ 13초, ⑳ 6초).
 * 판 안 모습은 menuPanels가 그리고, 이 파일은 시각에 따른 상태·카메라·큰 글자 자리만 정한다. 큰 글자와 ⑰ 원경 이름표는 판 밖 레이어(--foreground-on-page)다.
 * 움직임 줄이기에서는 각 마디가 마지막 상태로 정지한다(⑰은 «9조각»+지도 판, ⑱은 6/9 상세, ⑲는 9/9+완성 카드+게이지 상승 뒤, ⑳은 마지막 문구).
 */

const s = d.intro.scenarioB
const BIG_LEFT_BOX: CSSProperties = { ...bigText, position: 'absolute', top: 0, bottom: 0, left: SCENARIO_BIG_LEFT }
const RIGHT_BOX: CSSProperties = { ...bigText, position: 'absolute', top: 0, bottom: 0, ...SCENARIO_B_TEXT_BOX }
const PAN_TRANSITION = `transform ${SCENARIO_B_PAN_MS}ms ${SCENARIO_B_PAN_EASE}`
const CURSOR_MS = 700

/** ⑰ 핀 이름표 한 개의 무대 자리(이름표 레이어 기준 px). 글자 폭은 글자 수 × 글자 크기로 넉넉히 어림한다 */
export function mapLabelRect(pin: (typeof DEMO_MAP_PINS)[number]) {
  const name = s.places[pin.place]
  const k = CAMERA.far.scale
  const width = Array.from(name).length * SCENARIO_B_LABEL_FONT
  const cx = pin.x * k
  const pinY = MENU_FAR_TOP + pin.y * k
  const reach = SCENARIO_B_PIN_RADIUS * k + SCENARIO_B_LABEL_GAP
  const top = pin.side === 'above' ? pinY - reach - SCENARIO_B_LABEL_LINE : pinY + reach
  return { name, left: cx - width / 2, top, width, height: SCENARIO_B_LABEL_LINE }
}

// ── ⑰ 도시에 흩어진 9조각 (0–8초) ───────────────────────────────────────────
const S17_TEXT_AT = 300
const S17_TEXT_OUT_AT = 3000
const S17_PAN_AT = 3100

export function ScenarioScene17({ t: time, reduced }: SceneProps) {
  const mapOn = reduced || time >= S17_TEXT_OUT_AT
  const shift = reduced || time >= S17_PAN_AT ? SCENARIO_B_PAN_TO_X : SCENARIO_B_PAN_FROM_X
  const transition = reduced ? 'none' : PAN_TRANSITION
  return (
    <div style={FILL}>
      {/* 0–3초: 한 줄. «9조각» 자리가 그림 슬롯으로 돌다가 글자로 멈춘다 */}
      <BlurIn
        show={!reduced && time >= S17_TEXT_AT && time < S17_TEXT_OUT_AT}
        reduced={reduced}
        className="flex items-center text-2xl font-extrabold whitespace-nowrap break-keep"
        style={{ ...BIG_LEFT_BOX, gap: 10 }}
      >
        <span>{s.scatterPhrase}</span>
        <ImageSlot
          frames={[
            ...DEMO_SLOT_IMAGES.map((src) => <BadgeThumb key={src} src={src} size={40} />),
            <span key="word">{s.pieceWord}</span>,
          ]}
          elapsedMs={time - S17_TEXT_AT}
          size={44}
          width={100}
          reduced={reduced}
          settleAfterMs={1400}
        />
      </BlurIn>
      {/* 움직임 줄이기: 지도 위 윗띠에 문구를 둔다 */}
      {reduced && (
        <div className="text-2xl font-extrabold whitespace-nowrap break-keep" style={{ ...bigText, position: 'absolute', left: SCENARIO_BIG_LEFT, top: 6 }}>
          {s.scatterPhrase} {s.pieceWord}
        </div>
      )}

      {/* 3–8초: 원경 지도 판이 가로로 패닝하고, 핀 이름표는 판 밖 레이어에서 같은 움직임으로 따라간다 */}
      <Camera distance="far" reduced={reduced}>
        <BlurIn show={mapOn} reduced={reduced}>
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: SCENARIO_B_MAP_WIDTH,
              transform: `translate(${shift}px, ${MENU_FAR_TOP / CAMERA.far.scale}px)`,
              transition,
            }}
          >
            <CheckinPanel
              height={MENU_FAR_PANEL_HEIGHT}
              reduced={reduced}
              pressedIndex={null}
              cardUp={false}
              card="none"
              allFilled
              pinLabels={false}
              pins={DEMO_MAP_PINS.map((pin) => ({ x: pin.x, y: pin.y, name: s.places[pin.place] }))}
            />
          </div>
        </BlurIn>
      </Camera>
      <BlurIn show={mapOn} reduced={reduced} style={FILL}>
        <div style={{ position: 'absolute', left: 0, top: 0, transform: `translateX(${CAMERA.far.x + shift * CAMERA.far.scale}px)`, transition }}>
          {DEMO_MAP_PINS.map((pin) => {
            const rect = mapLabelRect(pin)
            return (
              <span
                key={rect.name}
                className="absolute text-sm font-bold whitespace-nowrap break-keep"
                style={{ ...bigText, left: rect.left, top: rect.top, width: rect.width, textAlign: 'center', lineHeight: `${rect.height}px` }}
              >
                {rect.name}
              </span>
            )
          })}
        </div>
      </BlurIn>
    </div>
  )
}

/** 판 좌표: 장소 카드 가운데 / 카드 안 «픽업» 단추 가운데 / 조각 줄 앞쪽(드랍 자리) */
const POI_CARD_CENTER: Point = { x: 215, y: 264 }
const PICKUP_POINT: Point = { x: 350, y: 284 }
const DROP_POINT: Point = { x: 70, y: 262 }
const DOT_MOVE = 600

/** 컬렉션 상세 판: 무대 왼쪽에 SCENARIO_B_DETAIL_SCALE 배로 놓는다. 올라오며 나타난다 */
function DetailLayer({ show, filledCount, reduced }: { show: boolean; filledCount: number; reduced: boolean }) {
  return (
    <div
      style={{
        position: 'absolute',
        left: SCENARIO_B_DETAIL_LEFT,
        top: SCENARIO_B_DETAIL_TOP,
        width: SCENARIO_B_DETAIL_WIDTH,
        transformOrigin: '0 0',
        transform: `scale(${SCENARIO_B_DETAIL_SCALE})`,
      }}
    >
      <Rise risen={show} gone={!show} reduced={reduced}>
        <CollectionDetailPanel height={SCENARIO_B_DETAIL_HEIGHT} filledCount={filledCount} reduced={reduced} />
      </Rise>
    </div>
  )
}

/** 시작 시각부터 stepMs 간격으로 하나씩 차는 칸 수(최대 max). 시작 전은 0 */
const stepCount = (time: number, firstAt: number, stepMs: number, max: number) =>
  Math.max(0, Math.min(max, Math.floor((time - firstAt) / stepMs) + 1))

// ── ⑱ 장소마다 한 조각씩 (8–19초 = 마디 안 0–11초) ──────────────────────────
const S18_CARD_AT = 300
const S18_CARD_UP_AT = 600
const S18_ZOOM_AT = 1300
const S18_TEXT_AT = 1800
const S18_DOT_AT = 3000
const S18_DOT_OUT_AT = 4600
const S18_CARD_OUT_AT = 5400
const S18_DETAIL_AT = 6000
const S18_FILL_AT = 6600
const FILL_STEP_MS = 750
const S18_PINS = [0, 3, 4, 6].map((place, i) => ({ ...CHECKIN_MARKERS[i], name: s.places[place] }))

export function ScenarioScene18({ t: time, reduced }: SceneProps) {
  const pressAt = S18_DOT_AT + DOT_MOVE
  const filled = reduced ? 6 : stepCount(time, S18_FILL_AT, FILL_STEP_MS, 6)
  return (
    <div style={FILL}>
      {/* 0–6초: 장소 카드. 중경에서 당겨 정착한다 */}
      {!reduced && (
        <>
          <Camera distance="mid" reduced={reduced}>
            <Rise risen={time >= S18_CARD_AT} gone={time >= S18_CARD_OUT_AT} reduced={reduced}>
              <div style={zoomStyle(time >= S18_ZOOM_AT, POI_CARD_CENTER, SCENARIO_B_CARD_TARGET, reduced, SCENARIO_B_CARD_ZOOM)}>
                <CheckinPanel
                  height={MENU_MID_PANEL_HEIGHT}
                  reduced={reduced}
                  pressedIndex={0}
                  cardUp={time >= S18_CARD_UP_AT}
                  card="piece"
                  piece={{ placeName: s.places[0], pieceIndex: 2, pieceShown: true }}
                  pickupPressed={within(time, pressAt, PRESS_HOLD_MS)}
                  pins={S18_PINS}
                />
                <Dot
                  time={time}
                  start={S18_DOT_AT}
                  end={S18_DOT_OUT_AT}
                  from={{ x: PICKUP_POINT.x + 20, y: PICKUP_POINT.y + DOT_START_Y }}
                  to={PICKUP_POINT}
                  moveMs={DOT_MOVE}
                  reduced={reduced}
                />
              </div>
            </Rise>
          </Camera>
          <BlurIn show={time >= S18_TEXT_AT && time < S18_CARD_OUT_AT} reduced={reduced} className={BIG_CLASS} style={RIGHT_BOX}>
            {s.onePerPlace}
          </BlurIn>
        </>
      )}

      {/* 6–11초: 컬렉션 상세. 칸에 조각이 차례로 꽂혀 6/9가 된다 */}
      <DetailLayer show={reduced || time >= S18_DETAIL_AT} filledCount={filled} reduced={reduced} />
    </div>
  )
}

// ── ⑲ 남는 건 두고, 필요한 건 가져와요 (19–32초 = 마디 안 0–13초) ───────────
const S19_TEXT_AT = 500
const S19_WORD_AT = 2400
const S19_CURSOR_AT = 300
const S19_CURSOR_IN_AT = 700
const S19_DROP_AT = 1800
const S19_CURSOR_OUT_AT = 2800
const S19_CURSOR_GONE_AT = 3400
const S19_DOT_AT = 4200
const S19_DOT_OUT_AT = 5900
const S19_CARD_OUT_AT = 6500
const S19_PART2_AT = 7000
const S19_FILL_AT = 7500
const S19_COMPLETE_AT = 9800
const S19_GAUGE_AT = 10600
const S19_PINS = [1, 0, 5, 6].map((place, i) => ({ ...CHECKIN_MARKERS[i], name: s.places[place] }))
const CURSOR_START: Point = { x: 380, y: 40 }
const CURSOR_EXIT: Point = { x: 400, y: 20 }

export function ScenarioScene19({ t: time, reduced }: SceneProps) {
  const pressAt = S19_DOT_AT + DOT_MOVE
  const filled = reduced ? 9 : 6 + stepCount(time, S19_FILL_AT, FILL_STEP_MS, 3)
  const cursorAt = time >= S19_CURSOR_OUT_AT ? CURSOR_EXIT : time >= S19_CURSOR_IN_AT ? DROP_POINT : CURSOR_START
  const risen = reduced || time >= S19_GAUGE_AT
  const part2 = reduced || time >= S19_PART2_AT
  return (
    <div style={FILL}>
      {/* 0–7초: 장소 카드. 하루가 조각을 내려놓고 떠나면 손가락 점이 그 조각을 픽업한다 */}
      {!reduced && (
        <>
          <Camera distance="mid" reduced={reduced}>
            <Rise risen gone={time >= S19_CARD_OUT_AT} reduced={reduced}>
              <div style={zoomStyle(true, POI_CARD_CENTER, SCENARIO_B_CARD_TARGET, reduced, SCENARIO_B_CARD_ZOOM)}>
                <CheckinPanel
                  height={MENU_MID_PANEL_HEIGHT}
                  reduced={reduced}
                  pressedIndex={0}
                  cardUp
                  card="piece"
                  piece={{ placeName: s.places[1], pieceIndex: 6, pieceShown: time >= S19_DROP_AT }}
                  pickupPressed={within(time, pressAt, PRESS_HOLD_MS)}
                  pins={S19_PINS}
                />
                {time >= S19_CURSOR_AT && time < S19_CURSOR_GONE_AT && (
                  <BlurIn show={time < S19_CURSOR_OUT_AT} reduced={reduced} style={{ position: 'absolute', left: 0, top: 0 }}>
                    <div
                      className="absolute left-0 top-0 pointer-events-none"
                      style={{ transform: `translate(${cursorAt.x}px, ${cursorAt.y}px)`, transition: `transform ${CURSOR_MS}ms ${EASE_OUT}` }}
                    >
                      <NameCursor tone="blue" name={d.intro.philosophy.people.haru} />
                    </div>
                  </BlurIn>
                )}
                <Dot
                  time={time}
                  start={S19_DOT_AT}
                  end={S19_DOT_OUT_AT}
                  from={{ x: PICKUP_POINT.x + 20, y: PICKUP_POINT.y + DOT_START_Y }}
                  to={PICKUP_POINT}
                  moveMs={DOT_MOVE}
                  reduced={reduced}
                />
              </div>
            </Rise>
          </Camera>
          <BlurIn show={time >= S19_TEXT_AT && time < S19_CARD_OUT_AT} reduced={reduced} className={BIG_CLASS} style={RIGHT_BOX}>
            <span>{s.leavePhrase}</span>
            <WordSwap words={s.takeWords} elapsedMs={time - S19_WORD_AT} reduced={reduced} />
          </BlurIn>
        </>
      )}

      {/* 7–13초: 7·8·9번째 칸이 차 9/9, 완성 카드, 챕터 게이지 상승 */}
      <DetailLayer show={part2} filledCount={filled} reduced={reduced} />
      <BlurIn
        show={reduced || time >= S19_COMPLETE_AT}
        reduced={reduced}
        style={{ position: 'absolute', top: 0, bottom: 0, display: 'flex', alignItems: 'center', pointerEvents: 'none', ...SCENARIO_B_COMPLETE_BOX }}
      >
        <div aria-hidden="true" inert style={{ width: '100%' }}>
          <CollectionGridCard
            completed
            name={s.collectionName}
            imageUrl={DEMO_SLOT_IMAGES[0]}
            collected={9}
            total={9}
            rarities={['rare', 'epic']}
          />
        </div>
      </BlurIn>
      <BlurIn show={part2} reduced={reduced} style={FILL}>
        <div aria-hidden="true" inert style={{ position: 'absolute', top: 0, bottom: 0, display: 'flex', alignItems: 'center', ...SCENARIO_GAUGE_BOX }}>
          <Gauge value={risen ? DEMO_CHAPTER_RISEN : DEMO_CHAPTER} />
        </div>
      </BlurIn>
    </div>
  )
}

// ── ⑳ 완성하면 한정 아이템 배지 → 가장 높은 등급이면 파트너 브랜드 혜택 (32–38초 = 마디 안 0–6초) ──
const S20_PHRASE_AT = 300
const S20_SWAP_MS = 2500

export function ScenarioScene20({ t: time, reduced }: SceneProps) {
  return (
    <div style={FILL}>
      <BlurIn show={reduced || time >= S20_PHRASE_AT} reduced={reduced} className={BIG_CLASS} style={BIG_LEFT_BOX}>
        <WordSwap words={s.completeWords} elapsedMs={time - S20_PHRASE_AT} intervalMs={S20_SWAP_MS} reduced={reduced} />
      </BlurIn>
    </div>
  )
}

/** 마디 ⑰ 8초 + ⑱ 11초 + ⑲ 13초 + ⑳ 6초 = 38초. 위치 표시는 «9조각 · n/4» */
const positionName = s.positionName
export const SCENARIO_B_SCENES: readonly SceneDefinition[] = [
  { id: 'scenario-b-1', chapterId: 'scenario', positionName, durationMs: 8000, Component: ScenarioScene17 },
  { id: 'scenario-b-2', chapterId: 'scenario', positionName, durationMs: 11000, Component: ScenarioScene18 },
  { id: 'scenario-b-3', chapterId: 'scenario', positionName, durationMs: 13000, Component: ScenarioScene19 },
  { id: 'scenario-b-4', chapterId: 'scenario', positionName, durationMs: 6000, Component: ScenarioScene20 },
]
