'use client'

import type { CSSProperties, ReactNode } from 'react'
import { d } from '@/lib/i18n'
import { NameCursor } from '@/components/ui/NameCursor'
import { captureAspect, firstAvailable, targetRatio, type CaptureId } from '@/lib/introCapture/captureMeta'
import { captureView } from '@/lib/introCapture/captureView'
import { Camera } from '../IntroStage'
import {
  CAMERA,
  EASE_OUT,
  MENU_FAR_PANEL_HEIGHT,
  MENU_FAR_TOP,
  MENU_PANEL_WIDTH,
  MENU_TEXT_BOX,
  SCENARIO_B_PAN_MS,
  SCENARIO_BIG_LEFT,
  STAGE_WIDTH,
} from '../introConfig'
import { DEMO_SLOT_IMAGES } from '../demoData'
import { BlurIn } from '../motion/BlurIn'
import { ImageSlot } from '../motion/ImageSlot'
import { WordSwap } from '../motion/WordSwap'
import { CapturePanel } from './CapturePanel'
import { BadgeThumb, type SceneDefinition, type SceneProps } from './openScenes'
import { BIG_CLASS, DOT_START_Y, Dot, FILL, GaugePanel, PANEL_IN_AT, bigText, layer, midPanel, midView, type Point } from './sceneKit'

/**
 * 시나리오 B 마디 ⑰~⑳(티켓 20261130_2217, 판은 실제 화면 캡처로 교체 — 티켓 20261201_0201 C-3). 시간축은 상위 티켓 20261130_1514 스토리보드 «B. 도시에 흩어진 9조각» 표다(⑰ 8초, ⑱ 11초, ⑲ 13초, ⑳ 6초).
 * 판은 캡처 이미지와 좌표(`targets.meta.json`)로 그리고, 이 파일은 시각에 따른 상태·점·커서·확대 중심·큰 글자 자리만 정한다. 캡처가 없으면 글자 없는 빈 판 틀로 물러선다.
 * 지도 캡처(`map-*`)는 사용자가 주는 파일이다 — 같은 id로 들어오면 지도 없는 장소 카드 캡처를 코드 수정 없이 대신한다.
 * 움직임 줄이기에서는 각 마디가 마지막 상태로 정지한다(⑰은 «9조각»+지도 판, ⑱은 6/9 상세, ⑲는 9/9+게이지 상승 뒤, ⑳은 마지막 문구).
 */

const s = d.intro.scenarioB
const BIG_LEFT_BOX: CSSProperties = { ...bigText, position: 'absolute', top: 0, bottom: 0, left: SCENARIO_BIG_LEFT }
const RIGHT_BOX: CSSProperties = { ...bigText, position: 'absolute', top: 0, bottom: 0, ...MENU_TEXT_BOX }
const CURSOR_MS = 700
const DOT_MOVE = 600
const DOT_FROM_OFFSET = { x: 20, y: DOT_START_Y }

function MidCapture({ show, reduced, panel, dots }: { show: boolean; reduced: boolean; panel: ReactNode; dots?: ReactNode }) {
  return (
    <Camera distance="mid" reduced={reduced}>
      <BlurIn show={show} reduced={reduced}>
        {panel}
      </BlurIn>
      {dots}
    </Camera>
  )
}

// ── ⑰ 도시에 흩어진 9조각 (0–8초) ───────────────────────────────────────────
const S17_TEXT_AT = 300
const S17_TEXT_OUT_AT = 3000
const S17_PAN_AT = 3100
const MAP_IDS = ['map-pins'] as const satisfies readonly CaptureId[]

export function ScenarioScene17({ t: time, reduced }: SceneProps) {
  const mapOn = reduced || time >= S17_TEXT_OUT_AT
  const panned = reduced || time >= S17_PAN_AT
  const h = MENU_FAR_PANEL_HEIGHT
  const id = firstAvailable(MAP_IDS)
  // 원경 패닝: 지도 캡처가 판 창 안에서 위에서 아래로 천천히 넘어간다(캡처가 창보다 길 때만 움직인다)
  const base = captureView({ winW: MENU_PANEL_WIDTH, winH: h, aspect: captureAspect(id ?? MAP_IDS[0]), zoom: 1, focus: { x: 0.5, y: 0 }, anchor: { x: 0.5, y: 0 } })
  const view = captureView({ winW: MENU_PANEL_WIDTH, winH: h, aspect: captureAspect(id ?? MAP_IDS[0]), zoom: 1, focus: { x: 0.5, y: 0 }, anchor: { x: 0.5, y: 0 }, scrollY: panned ? base.maxScroll : 0 })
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

      {/* 3–8초: 원경 지도 캡처 판. 가운데 정렬로 놓는다 */}
      <Camera distance="far" reduced={reduced}>
        <BlurIn show={mapOn} reduced={reduced}>
          <div style={{ position: 'absolute', left: (STAGE_WIDTH / 2 - CAMERA.far.x) / CAMERA.far.scale - MENU_PANEL_WIDTH / 2, top: MENU_FAR_TOP / CAMERA.far.scale, width: MENU_PANEL_WIDTH }}>
            <CapturePanel width={MENU_PANEL_WIDTH} height={h} layers={[layer(MAP_IDS, true)]} view={view} reduced={reduced} moveMs={SCENARIO_B_PAN_MS} />
          </div>
        </BlurIn>
      </Camera>
    </div>
  )
}

// ── ⑱ 장소마다 한 조각씩 (8–19초 = 마디 안 0–11초) ──────────────────────────
const S18_TEXT_AT = 1800
const S18_DOT_AT = 3000
const S18_DOT_OUT_AT = 4600
const S18_CARD_OUT_AT = 5400
const S18_DETAIL_AT = 6000
const S18_CARD_IDS = ['map-poi-piece-1', 'poi-piece-1'] as const satisfies readonly CaptureId[]
const S18_DETAIL_IDS = ['collection-6'] as const satisfies readonly CaptureId[]

export function ScenarioScene18({ t: time, reduced }: SceneProps) {
  const detail = reduced || time >= S18_DETAIL_AT
  const cardId = firstAvailable(S18_CARD_IDS) ?? S18_CARD_IDS[1]
  const cardView = midView(S18_CARD_IDS, { id: cardId, name: 'poiPickupButton' })
  const detailView = midView(S18_DETAIL_IDS, { id: 'collection-6', name: 'collectionGrid' })
  const to = cardView.at(targetRatio(cardId, 'poiPickupButton'))
  return (
    <div style={FILL}>
      <MidCapture
        show={reduced || time >= PANEL_IN_AT}
        reduced={reduced}
        panel={midPanel([layer(S18_CARD_IDS, !detail), layer(S18_DETAIL_IDS, detail)], detail ? detailView : cardView, reduced)}
        dots={<Dot time={time} start={S18_DOT_AT} end={S18_DOT_OUT_AT} from={{ x: to.x + DOT_FROM_OFFSET.x, y: to.y + DOT_FROM_OFFSET.y }} to={to} moveMs={DOT_MOVE} reduced={reduced} />}
      />
      <BlurIn show={!reduced && time >= S18_TEXT_AT && time < S18_CARD_OUT_AT} reduced={reduced} className={BIG_CLASS} style={RIGHT_BOX}>
        {s.onePerPlace}
      </BlurIn>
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
const S19_GAUGE_AT = 10600
const BEFORE_IDS = ['map-poi-piece-2-empty', 'poi-piece-2-empty'] as const satisfies readonly CaptureId[]
const AFTER_IDS = ['map-poi-piece-2', 'poi-piece-2'] as const satisfies readonly CaptureId[]
const COMPLETE_IDS = ['collection-9'] as const satisfies readonly CaptureId[]
const S19_GAUGE_IDS = ['gauge-start', 'gauge-risen'] as const satisfies readonly CaptureId[]
const CURSOR_START: Point = { x: 380, y: 40 }
const CURSOR_EXIT: Point = { x: 400, y: 20 }

export function ScenarioScene19({ t: time, reduced }: SceneProps) {
  const part2 = reduced || time >= S19_PART2_AT
  const dropped = time >= S19_DROP_AT
  const afterId = firstAvailable(AFTER_IDS) ?? AFTER_IDS[1]
  const cardView = midView(AFTER_IDS, { id: afterId, name: 'poiPickupButton' })
  const detailView = midView(COMPLETE_IDS, { id: 'collection-9', name: 'collectionGrid' })
  const pickAt = cardView.at(targetRatio(afterId, 'poiPickupButton'))
  const dropAt = cardView.at(targetRatio(afterId, 'poiPieceRow'))
  const cursorAt = time >= S19_CURSOR_OUT_AT ? CURSOR_EXIT : time >= S19_CURSOR_IN_AT ? dropAt : CURSOR_START
  const risen = reduced || time >= S19_GAUGE_AT
  return (
    <div style={FILL}>
      <MidCapture
        show={reduced || time >= PANEL_IN_AT}
        reduced={reduced}
        panel={midPanel(
          [layer(BEFORE_IDS, !part2 && !dropped), layer(AFTER_IDS, !part2 && dropped), layer(COMPLETE_IDS, part2)],
          part2 ? detailView : cardView,
          reduced,
        )}
        dots={
          <>
            {/* 이하루가 조각을 내려놓고 떠나면 손가락 점이 그 조각을 픽업한다 */}
            {!reduced && time >= S19_CURSOR_AT && time < S19_CURSOR_GONE_AT && (
              <BlurIn show={time < S19_CURSOR_OUT_AT} reduced={reduced} style={{ position: 'absolute', left: 0, top: 0 }}>
                <div
                  className="absolute left-0 top-0 pointer-events-none"
                  style={{ transform: `translate(${cursorAt.x}px, ${cursorAt.y}px)`, transition: `transform ${CURSOR_MS}ms ${EASE_OUT}` }}
                >
                  <NameCursor tone="blue" name={d.intro.philosophy.people.haru} />
                </div>
              </BlurIn>
            )}
            <Dot time={time} start={S19_DOT_AT} end={S19_DOT_OUT_AT} from={{ x: pickAt.x + DOT_FROM_OFFSET.x, y: pickAt.y + DOT_FROM_OFFSET.y }} to={pickAt} moveMs={DOT_MOVE} reduced={reduced} />
          </>
        }
      />
      <BlurIn show={!reduced && time >= S19_TEXT_AT && time < S19_CARD_OUT_AT} reduced={reduced} className={BIG_CLASS} style={RIGHT_BOX}>
        <span>{s.leavePhrase}</span>
        <WordSwap words={s.takeWords} elapsedMs={time - S19_WORD_AT} reduced={reduced} />
      </BlurIn>

      {/* 7–13초: 컬렉션 9/9 완성 캡처(왼쪽), 챕터 게이지 상승 캡처(오른쪽) */}
      <BlurIn show={part2} reduced={reduced} style={FILL}>
        <GaugePanel ids={S19_GAUGE_IDS} shown={risen ? 1 : 0} reduced={reduced} />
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
