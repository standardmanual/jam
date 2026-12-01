'use client'

import type { CSSProperties } from 'react'
import { d } from '@/lib/i18n'
import { NameCursor } from '@/components/ui/NameCursor'
import { firstAvailable, targetRatio, type CaptureId } from '@/lib/introCapture/captureMeta'
import { EASE_OUT, PHONE_TOP, PHONE_WIDTH, SCENARIO_B_PAN_MS, SCENARIO_BIG_LEFT } from '../introConfig'
import { DEMO_SLOT_IMAGES } from '../demoData'
import { BlurIn } from '../motion/BlurIn'
import { EmphasisText } from '../motion/emphasis'
import { ImageSlot } from '../motion/ImageSlot'
import { WordSwap } from '../motion/WordSwap'
import { BadgeThumb, type SceneDefinition, type SceneProps } from './openScenes'
import { BIG_CLASS, DOT_START_Y, Dot, FILL, GaugePanel, PANEL_IN_AT, PhoneSlot, bigText, layer, phoneLeft, phoneView, phoneViewFocus, screenPoint, textBoxStyle, type PhoneSide, type Point } from './sceneKit'

/**
 * 시나리오 B 마디 ⑰~⑳(티켓 20261130_2217, 판은 실제 화면 캡처로 교체 — 티켓 20261201_0201 C-3, 폰 목업 — 티켓 20261201_1850 C-7). 시간축은 상위 티켓 20261130_1514 스토리보드 «B. 도시에 흩어진 9조각» 표다(⑰ 8초, ⑱ 11초, ⑲ 13초, ⑳ 6초).
 * 서비스 화면은 폰 목업 안에 캡처 한 장을 폭 100%로 통째로 놓고, 이 파일은 시각에 따른 상태·점·커서·큰 글자 자리만 정한다. 캡처가 없으면 글자 없는 빈 폰 화면으로 물러선다.
 * ⑰은 폰이 오른쪽·큰 글자가 왼쪽, ⑱⑲는 폰이 왼쪽·큰 글자가 오른쪽이다(한 마디 안에서는 폰 자리를 옮기지 않는다).
 * 지도 캡처(`map-*`)는 사용자가 주는 파일이다 — 같은 id로 들어오면 지도 없는 장소 카드 캡처를 코드 수정 없이 대신한다.
 * 움직임 줄이기에서는 각 마디가 마지막 상태로 정지한다(⑰은 «9조각»+지도 폰, ⑱은 6/9 상세, ⑲는 9/9+게이지 상승 뒤, ⑳은 마지막 문구).
 */

const s = d.intro.scenarioB
const BIG_LEFT_BOX: CSSProperties = { ...bigText, position: 'absolute', top: 0, bottom: 0, left: SCENARIO_BIG_LEFT }
const CURSOR_MS = 700
const DOT_MOVE = 600
const DOT_FROM_OFFSET = { x: 20, y: DOT_START_Y }
/** ⑱⑲ 폰 자리 */
const SIDE: PhoneSide = 'left'

// ── ⑰ 도시에 흩어진 9조각 (0–8초) ───────────────────────────────────────────
const S17_TEXT_AT = 300
const S17_TEXT_OUT_AT = 3000
const S17_PAN_AT = 3100
const MAP_IDS = ['map-pins'] as const satisfies readonly CaptureId[]

export function ScenarioScene17({ t: time, reduced }: SceneProps) {
  const mapOn = reduced || time >= S17_TEXT_OUT_AT
  const panned = reduced || time >= S17_PAN_AT
  // 지도 캡처가 폰 화면 안에서 위에서 아래로 천천히 넘어간다(캡처가 화면보다 길 때만 움직인다)
  const view = phoneView(MAP_IDS, panned ? phoneView(MAP_IDS).maxScroll : 0)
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
      {/* 움직임 줄이기: 폰 반대편에 문구를 둔다 */}
      {reduced && (
        <div className="flex items-center text-2xl font-extrabold whitespace-nowrap break-keep" style={BIG_LEFT_BOX}>
          {s.scatterPhrase} {s.pieceWord}
        </div>
      )}

      {/* 3–8초: 지도 캡처 폰(오른쪽) */}
      <PhoneSlot side="right" show={mapOn} reduced={reduced} layers={[layer(MAP_IDS, true)]} view={view} moveMs={SCENARIO_B_PAN_MS} />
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
/** 컬렉션 상세(긴 캡처)에서 조각 칸이 놓일 폰 화면 안 높이 비율 */
const DETAIL_ANCHOR_Y = 0.35

export function ScenarioScene18({ t: time, reduced }: SceneProps) {
  const detail = reduced || time >= S18_DETAIL_AT
  const cardId = firstAvailable(S18_CARD_IDS) ?? S18_CARD_IDS[1]
  const cardView = phoneView(S18_CARD_IDS)
  // 컬렉션 상세는 화면보다 긴 캡처라, 조각 칸(collectionGrid)이 화면 위쪽에 오게 넘긴 채 가득 채워 보인다
  const detailView = phoneViewFocus(S18_DETAIL_IDS, targetRatio('collection-6', 'collectionGrid'), DETAIL_ANCHOR_Y)
  const to = screenPoint(SIDE, cardView, targetRatio(cardId, 'poiPickupButton'))
  return (
    <div style={FILL}>
      <PhoneSlot
        side={SIDE}
        show={reduced || time >= PANEL_IN_AT}
        reduced={reduced}
        layers={[layer(S18_CARD_IDS, !detail), layer(S18_DETAIL_IDS, detail)]}
        view={detail ? detailView : cardView}
      />
      <Dot time={time} start={S18_DOT_AT} end={S18_DOT_OUT_AT} from={{ x: to.x + DOT_FROM_OFFSET.x, y: to.y + DOT_FROM_OFFSET.y }} to={to} moveMs={DOT_MOVE} reduced={reduced} />
      <BlurIn show={!reduced && time >= S18_TEXT_AT && time < S18_CARD_OUT_AT} reduced={reduced} className={BIG_CLASS} style={textBoxStyle(SIDE)}>
        <EmphasisText text={s.onePerPlace} />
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
/** 이름표 커서는 폰 오른쪽 위 바깥에서 들어와 조각 줄로 가고, 조각을 놓은 뒤 같은 쪽으로 나간다(무대 좌표) */
const CURSOR_START: Point = { x: phoneLeft(SIDE) + PHONE_WIDTH + 24, y: PHONE_TOP + 24 }
const CURSOR_EXIT: Point = { x: phoneLeft(SIDE) + PHONE_WIDTH + 44, y: PHONE_TOP + 8 }

export function ScenarioScene19({ t: time, reduced }: SceneProps) {
  const part2 = reduced || time >= S19_PART2_AT
  const dropped = time >= S19_DROP_AT
  const afterId = firstAvailable(AFTER_IDS) ?? AFTER_IDS[1]
  const cardView = phoneView(AFTER_IDS)
  const detailView = phoneViewFocus(COMPLETE_IDS, targetRatio('collection-9', 'collectionGrid'), DETAIL_ANCHOR_Y)
  const pickAt = screenPoint(SIDE, cardView, targetRatio(afterId, 'poiPickupButton'))
  const dropAt = screenPoint(SIDE, cardView, targetRatio(afterId, 'poiPieceRow'))
  const cursorAt = time >= S19_CURSOR_OUT_AT ? CURSOR_EXIT : time >= S19_CURSOR_IN_AT ? dropAt : CURSOR_START
  const risen = reduced || time >= S19_GAUGE_AT
  return (
    <div style={FILL}>
      <PhoneSlot
        side={SIDE}
        show={reduced || time >= PANEL_IN_AT}
        reduced={reduced}
        layers={[layer(BEFORE_IDS, !part2 && !dropped), layer(AFTER_IDS, !part2 && dropped), layer(COMPLETE_IDS, part2)]}
        view={part2 ? detailView : cardView}
      />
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
      <BlurIn show={!reduced && time >= S19_TEXT_AT && time < S19_CARD_OUT_AT} reduced={reduced} className={BIG_CLASS} style={textBoxStyle(SIDE)}>
        <span>{s.leavePhrase}</span>
        <WordSwap words={s.takeWords} elapsedMs={time - S19_WORD_AT} reduced={reduced} />
      </BlurIn>

      {/* 7–13초: 같은 폰은 컬렉션 9/9 완성 캡처, 옆 폰은 챕터 게이지 상승 캡처 */}
      <GaugePanel ids={S19_GAUGE_IDS} shown={risen ? 1 : 0} show={part2} reduced={reduced} side={SIDE} slot={1} />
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
