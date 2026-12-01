'use client'

import type { CSSProperties, ReactNode } from 'react'
import { d } from '@/lib/i18n'
import { captureAspect, firstAvailable, targetRatio, type CaptureId, type Ratio } from '@/lib/introCapture/captureMeta'
import { captureView, type CaptureView } from '@/lib/introCapture/captureView'
import { Camera } from '../IntroStage'
import {
  EASE_OUT,
  MENU_CAPTURE_ANCHOR,
  MENU_CAPTURE_ZOOM,
  MENU_MID_PANEL_HEIGHT,
  MENU_PANEL_WIDTH,
  MENU_TEXT_BOX,
  SCENARIO_BIG_LEFT,
  SCENARIO_C_FAR_TEXT_TOP,
  SCENARIO_C_MIX_PAN_MS,
  SCENARIO_C_MIX_ZOOM,
  SCENARIO_C_PAN_MS,
  SCENARIO_C_PAN_STEP,
  SCENARIO_C_PILL_ANCHOR,
  SCENARIO_C_PILL_ZOOM,
} from '../introConfig'
import { BlurIn } from '../motion/BlurIn'
import { WordSwap } from '../motion/WordSwap'
import type { SceneDefinition, SceneProps } from './openScenes'
import { BIG_CLASS, DOT_START_Y, Dot, FILL, PANEL_IN_AT, bigText, layer, midPanel, midView, type Point } from './sceneKit'

/**
 * 시나리오 C 마디 ㉑~㉔(티켓 20261201_1042). 실제 레시피 «녹음 부스의 셔터 소리»를 실제 화면 캡처로 보여 준다.
 * 시간축은 티켓 「새 스토리보드」 표다(㉑ 9초, ㉒ 12초, ㉓ 12초, ㉔ 5초 = 38초). 시나리오 D·B와 같이 판은 캡처 이미지와 좌표로 그리고,
 * 이 파일은 시각에 따른 상태·점·확대 중심·큰 글자 자리만 정한다. 캡처가 없으면 글자 없는 빈 판 틀과 판 가운데 좌표로 물러선다.
 * 움직임 줄이기에서는 각 마디가 마지막 상태로 정지한다(㉑은 재료 0칸 믹스 화면, ㉒는 «홍대입구역» 장소 카드, ㉓은 결과, ㉔는 «파트너 브랜드 혜택»). 점은 그리지 않는다.
 */

const s = d.intro.scenarioC
const RIGHT_BOX: CSSProperties = { ...bigText, position: 'absolute', top: 0, bottom: 0, ...MENU_TEXT_BOX }
const DOT_MOVE = 600
const DOT_FROM_OFFSET = { x: 20, y: DOT_START_Y }

const mid = (a: Ratio, b: Ratio): Ratio => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })

/** 중경 판 창 안 캡처 위치(배율·놓일 자리를 고를 수 있다). 대상 비율은 meta 좌표에서만 나온다 */
function view(ids: readonly CaptureId[], focus: Ratio, zoom: number, anchor: Ratio): CaptureView {
  const id = firstAvailable(ids)
  return captureView({ winW: MENU_PANEL_WIDTH, winH: MENU_MID_PANEL_HEIGHT, aspect: captureAspect(id ?? ids[0]), zoom, focus, anchor })
}

function Stage({ show, reduced, panel, dots, distance = 'mid', moveMs }: { show: boolean; reduced: boolean; panel: ReactNode; dots?: ReactNode; distance?: 'far' | 'mid'; moveMs?: number }) {
  return (
    <Camera distance={distance} reduced={reduced} moveMs={moveMs}>
      <BlurIn show={show} reduced={reduced}>
        {panel}
      </BlurIn>
      {dots}
    </Camera>
  )
}

const MIX_0 = ['combine-0'] as const satisfies readonly CaptureId[]
const MIX_1 = ['combine-1'] as const satisfies readonly CaptureId[]
const MIX_3 = ['combine-3'] as const satisfies readonly CaptureId[]
const MIX_5 = ['combine-5'] as const satisfies readonly CaptureId[]
const MIX_RESULT = ['combine-result'] as const satisfies readonly CaptureId[]
/** 재료 칸 5개와 레시피 이름이 한 판에 같이 보이도록, 확대 중심을 레시피 이름 행과 칸 그리드의 가운데에 둔다 */
const mixFocus = (id: CaptureId): Ratio => mid(targetRatio(id, 'combineRecipeRow'), targetRatio(id, 'combineSlotGrid'))
const CENTER: Ratio = { x: 0.5, y: 0.5 }

// ── ㉑ 재료 다섯 개를 모으면 (0–9초) ─────────────────────────────────────────
const S21_TEXT_AT = 400
const S21_TEXT_OUT_AT = 3600
const S21_RISE_AT = 4000

export function ScenarioScene21({ t: time, reduced }: SceneProps) {
  const risen = reduced || time >= S21_RISE_AT
  const v = view(MIX_0, mixFocus('combine-0'), SCENARIO_C_MIX_ZOOM, { x: 0.5, y: 0.5 })
  return (
    <div style={FILL}>
      {/* 0–4초: 원경의 작은 판 아래에 큰 글자. 4초부터 판이 중경으로 올라가고 큰 글자는 물러난다. 움직임 줄이기는 판 오른쪽 열에 둔다 */}
      <BlurIn
        show={!reduced && time >= S21_TEXT_AT && time < S21_TEXT_OUT_AT}
        reduced={reduced}
        className="text-2xl font-extrabold whitespace-nowrap break-keep"
        style={{ ...bigText, position: 'absolute', left: SCENARIO_BIG_LEFT, top: SCENARIO_C_FAR_TEXT_TOP }}
      >
        {s.gatherPhrase}
      </BlurIn>
      {reduced && (
        <div className={BIG_CLASS} style={RIGHT_BOX}>
          {s.gatherPhrase}
        </div>
      )}
      <Stage show={reduced || time >= PANEL_IN_AT} distance={risen ? 'mid' : 'far'} reduced={reduced} panel={midPanel([layer(MIX_0, true)], v, reduced)} />
    </div>
  )
}

// ── ㉒ 하나는 동기화로, 나머지는 장소에서 (9–21초 = 마디 안 0–12초) ──────────
const S22_TEXT_AT = 300
const S22_TEXT_OUT_AT = 3600
const S22_DOT_AT = 1100
const S22_REVEAL_AT = 2800
const S22_PLACES_AT = 4000
const S22_TEXT2_AT = 4600
const S22_DOT1_AT = 5600
const S22_DOT1_OUT_AT = 7000
const S22_PAN_AT = 7400
const S22_DOT2_AT = 9400
const S22_DOT2_OUT_AT = 10800
const HAP_IDS = ['poi-hapjeong'] as const satisfies readonly CaptureId[]
const HONG_IDS = ['poi-hongdae'] as const satisfies readonly CaptureId[]
const PILL_IDS = ['sync-pill'] as const satisfies readonly CaptureId[]
const REVEAL_IDS = ['sync-reveal-usb'] as const satisfies readonly CaptureId[]

export function ScenarioScene22({ t: time, reduced }: SceneProps) {
  const revealed = time >= S22_REVEAL_AT
  const places = reduced || time >= S22_PLACES_AT
  const panned = reduced || time >= S22_PAN_AT
  const pillView = view(PILL_IDS, targetRatio('sync-pill', 'syncButton'), SCENARIO_C_PILL_ZOOM, SCENARIO_C_PILL_ANCHOR)
  const revealView = view(REVEAL_IDS, CENTER, MENU_CAPTURE_ZOOM, MENU_CAPTURE_ANCHOR)
  const pillAt = pillView.at(targetRatio('sync-pill', 'syncButton'))
  const hapView = midView(HAP_IDS, { id: 'poi-hapjeong', name: 'poiPickupButton' })
  const hongView = midView(HONG_IDS, { id: 'poi-hongdae', name: 'poiPickupButton' })
  const hapAt = hapView.at(targetRatio('poi-hapjeong', 'poiPickupButton'))
  const hongAt = hongView.at(targetRatio('poi-hongdae', 'poiPickupButton'))
  const dot = (start: number, end: number, to: Point) => (
    <Dot time={time} start={start} end={end} from={{ x: to.x + DOT_FROM_OFFSET.x, y: to.y + DOT_FROM_OFFSET.y }} to={to} moveMs={DOT_MOVE} reduced={reduced} />
  )
  return (
    <div style={FILL}>
      {/* 판 뒤에 깔리는 큰 글자. 장소 카드가 옆으로 넘어갈 때 판이 글자 위를 지나간다 */}
      <BlurIn show={!reduced && time >= S22_TEXT_AT && time < S22_TEXT_OUT_AT} reduced={reduced} className={BIG_CLASS} style={RIGHT_BOX}>
        {s.syncPhrase}
      </BlurIn>
      <BlurIn show={reduced || time >= S22_TEXT2_AT} reduced={reduced} className={BIG_CLASS} style={RIGHT_BOX}>
        {s.placePhrase}
      </BlurIn>

      {/* 0–4초: 동기화 알약을 누르면 USB 메모리 획득 연출. 알약은 터치 크기가 보이도록 당겨서 본다 */}
      {!reduced && (
        <Stage
          show={time >= PANEL_IN_AT && !places}
          reduced={reduced}
          panel={midPanel([layer(PILL_IDS, !revealed), layer(REVEAL_IDS, revealed)], revealed ? revealView : pillView, reduced)}
          dots={<Dot time={time} start={S22_DOT_AT} end={S22_REVEAL_AT} from={{ x: pillAt.x + 6, y: pillAt.y + DOT_START_Y }} to={pillAt} moveMs={DOT_MOVE} reduced={reduced} />}
        />
      )}

      {/* 4–12초: «합정역» 장소 카드에서 픽업을 누르고, 옆으로 «홍대입구역» 장소 카드로 넘어가 픽업을 누른다 */}
      <Stage
        show={places}
        reduced={reduced}
        panel={
          <div style={{ position: 'relative', transform: `translateX(${panned ? -SCENARIO_C_PAN_STEP : 0}px)`, transition: reduced ? 'none' : `transform ${SCENARIO_C_PAN_MS}ms ${EASE_OUT}` }}>
            {/* 판 틀은 width 100%라 부모 폭이 있어야 보인다: 첫 카드는 흐름 안에 두어 감싸개에 크기를 주고, 둘째 카드는 같은 폭으로 옆에 띄운다 */}
            <div>{midPanel([layer(HAP_IDS, places)], hapView, reduced)}</div>
            <div style={{ position: 'absolute', left: SCENARIO_C_PAN_STEP, top: 0, width: '100%' }}>{midPanel([layer(HONG_IDS, places)], hongView, reduced)}</div>
          </div>
        }
        dots={
          <>
            {dot(S22_DOT1_AT, S22_DOT1_OUT_AT, hapAt)}
            {dot(S22_DOT2_AT, S22_DOT2_OUT_AT, hongAt)}
          </>
        }
      />
    </div>
  )
}

// ── ㉓ 믹스, 반셔터 간판 (21–33초 = 마디 안 0–12초) ──────────────────────────
const S23_THREE_AT = 2000
const S23_FIVE_AT = 4000
const S23_PAN_AT = 4600
const S23_DOT_AT = 6000
const S23_PRESSED_AT = S23_DOT_AT + DOT_MOVE
const S23_DOT_OUT_AT = 7600
const S23_RESULT_AT = 8000

export function ScenarioScene23({ t: time, reduced }: SceneProps) {
  const result = reduced || time >= S23_RESULT_AT
  const five = time >= S23_FIVE_AT
  const toMix = time >= S23_PAN_AT
  const gridView = view(MIX_5, mixFocus('combine-5'), SCENARIO_C_MIX_ZOOM, { x: 0.5, y: 0.5 })
  const mixView = view(MIX_5, targetRatio('combine-5', 'mixButton'), SCENARIO_C_MIX_ZOOM, { x: 0.5, y: 0.6 })
  const resultView = view(MIX_RESULT, CENTER, MENU_CAPTURE_ZOOM, MENU_CAPTURE_ANCHOR)
  const mixAt = mixView.at(targetRatio('combine-5', 'mixButton'))
  const current = result ? resultView : toMix ? mixView : gridView
  return (
    <div style={FILL}>
      {/* 판 밖 큰 글자는 두지 않는다 — 이 마디에서 판이 가장 크다 */}
      <Stage
        show={reduced || time >= PANEL_IN_AT}
        reduced={reduced}
        panel={midPanel(
          [
            layer(MIX_1, !result && time < S23_THREE_AT),
            layer(MIX_3, !result && time >= S23_THREE_AT && !five),
            layer(MIX_5, !result && five),
            layer(MIX_RESULT, result),
          ],
          current,
          reduced,
          SCENARIO_C_MIX_PAN_MS,
        )}
        dots={<Dot time={time} start={S23_DOT_AT} end={S23_DOT_OUT_AT} from={{ x: mixAt.x + DOT_FROM_OFFSET.x, y: mixAt.y + DOT_FROM_OFFSET.y }} to={mixAt} moveMs={DOT_MOVE} reduced={reduced} />}
      />
    </div>
  )
}

// ── ㉔ 레시피를 완성하면, 파트너 브랜드 혜택 (33–38초 = 마디 안 0–5초) ──────────
const S24_PHRASE_AT = 300
const S24_WORD_AT = 1500
/** 가운데 정렬은 시리즈를 마무리하는 이 마디에서만 쓴다 */
const CENTER_BOX: CSSProperties = { ...bigText, position: 'absolute', inset: 0, alignItems: 'center', textAlign: 'center' }

export function ScenarioScene24({ t: time, reduced }: SceneProps) {
  return (
    <div style={FILL}>
      <BlurIn show={reduced || time >= S24_PHRASE_AT} reduced={reduced} className={BIG_CLASS} style={CENTER_BOX}>
        <span>{s.completePhrase}</span>
        <WordSwap words={s.benefitWords} elapsedMs={time - S24_WORD_AT} reduced={reduced} />
      </BlurIn>
    </div>
  )
}

/** 마디 ㉑ 9초 + ㉒ 12초 + ㉓ 12초 + ㉔ 5초 = 38초. 위치 표시는 «레시피 · n/4» */
const positionName = s.positionName
export const SCENARIO_C_SCENES: readonly SceneDefinition[] = [
  { id: 'scenario-c-1', chapterId: 'scenario', positionName, durationMs: 9000, Component: ScenarioScene21 },
  { id: 'scenario-c-2', chapterId: 'scenario', positionName, durationMs: 12000, Component: ScenarioScene22 },
  { id: 'scenario-c-3', chapterId: 'scenario', positionName, durationMs: 12000, Component: ScenarioScene23 },
  { id: 'scenario-c-4', chapterId: 'scenario', positionName, durationMs: 5000, Component: ScenarioScene24 },
]
