'use client'

import type { CSSProperties } from 'react'
import { d } from '@/lib/i18n'
import { targetRatio, type CaptureId } from '@/lib/introCapture/captureMeta'
import { EASE_OUT, PHONE_PAN_STEP, SCENARIO_C_PAN_MS } from '../introConfig'
import { BlurIn } from '../motion/BlurIn'
import { EmphasisText } from '../motion/emphasis'
import { WordSwap } from '../motion/WordSwap'
import type { SceneDefinition, SceneProps } from './openScenes'
import { BIG_CLASS, DOT_FROM_OFFSET, DOT_MOVE, Dot, FILL, PANEL_IN_AT, PhoneSlot, bigText, layer, phoneView, screenPoint, textBoxStyle, type PhoneSide, type Point } from './sceneKit'

/**
 * 시나리오 C 마디 ㉑~㉔(티켓 20261201_1042, 폰 목업 — 티켓 20261201_1850 C-7). 실제 레시피 «녹음 부스의 셔터 소리»를 실제 화면 캡처로 보여 준다.
 * 시간축은 티켓 「새 스토리보드」 표다(㉑ 9초, ㉒ 12초, ㉓ 12초, ㉔ 5초 = 38초). 시나리오 D·B와 같이 서비스 화면은 폰 목업 안에 캡처 한 장을 폭 100%로 통째로 놓고,
 * 이 파일은 시각에 따른 상태·점·큰 글자 자리만 정한다. 캡처가 없으면 글자 없는 빈 폰 화면과 화면 가운데 좌표로 물러선다.
 * 폰 자리는 마디 안에서 고정한다(㉑ 오른쪽, ㉒㉓ 왼쪽). ㉒의 장소 카드 두 장은 폰 두 대가 통째로 옆으로 넘어간다.
 * 움직임 줄이기에서는 각 마디가 마지막 상태로 정지한다(㉑은 재료 0칸 믹스 화면, ㉒는 «홍대입구역» 장소 카드, ㉓은 결과, ㉔는 «파트너 브랜드 혜택»). 점은 그리지 않는다.
 */

const s = d.intro.scenarioC
/** ㉒㉓ 폰 자리 */
const SIDE: PhoneSide = 'left'

const MIX_0 = ['combine-0'] as const satisfies readonly CaptureId[]
const MIX_1 = ['combine-1'] as const satisfies readonly CaptureId[]
const MIX_3 = ['combine-3'] as const satisfies readonly CaptureId[]
const MIX_5 = ['combine-5'] as const satisfies readonly CaptureId[]
const MIX_RESULT = ['combine-result'] as const satisfies readonly CaptureId[]

// ── ㉑ 재료 다섯 개를 모으면 (0–9초) ─────────────────────────────────────────
const S21_TEXT_AT = 400
const S21_TEXT_OUT_AT = 3600

export function ScenarioScene21({ t: time, reduced }: SceneProps) {
  return (
    <div style={FILL}>
      {/* 0–4초: 폰(오른쪽) 반대편에 큰 글자. 4초에 큰 글자는 물러나고 폰은 그대로 남는다. 움직임 줄이기는 큰 글자를 계속 둔다 */}
      <BlurIn show={reduced || (time >= S21_TEXT_AT && time < S21_TEXT_OUT_AT)} reduced={reduced} className={BIG_CLASS} style={textBoxStyle('right')}>
        <EmphasisText text={s.gatherPhrase} />
      </BlurIn>
      <PhoneSlot side="right" show={reduced || time >= PANEL_IN_AT} reduced={reduced} layers={[layer(MIX_0, true)]} view={phoneView(MIX_0)} />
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
  const pillView = phoneView(PILL_IDS)
  const pillAt = screenPoint(SIDE, pillView, targetRatio('sync-pill', 'syncButton'))
  const hapAt = screenPoint(SIDE, phoneView(HAP_IDS), targetRatio('poi-hapjeong', 'poiPickupButton'))
  const hongAt = screenPoint(SIDE, phoneView(HONG_IDS), targetRatio('poi-hongdae', 'poiPickupButton'))
  const dot = (start: number, end: number, to: Point) => (
    <Dot time={time} start={start} end={end} from={{ x: to.x + DOT_FROM_OFFSET.x, y: to.y + DOT_FROM_OFFSET.y }} to={to} moveMs={DOT_MOVE} reduced={reduced} />
  )
  const shown = reduced || time >= PANEL_IN_AT
  return (
    <div style={FILL}>
      {/* 폰 뒤에 깔리는 큰 글자. 장소 카드 폰이 옆으로 넘어올 때 폰이 글자 위를 지나간다 */}
      <BlurIn show={!reduced && time >= S22_TEXT_AT && time < S22_TEXT_OUT_AT} reduced={reduced} className={BIG_CLASS} style={textBoxStyle(SIDE)}>
        <EmphasisText text={s.syncPhrase} />
      </BlurIn>
      <BlurIn show={reduced || time >= S22_TEXT2_AT} reduced={reduced} className={BIG_CLASS} style={textBoxStyle(SIDE)}>
        <EmphasisText text={s.placePhrase} />
      </BlurIn>

      {/* 0–4초: 같은 폰에서 동기화 알약을 누르면 USB 메모리 획득 연출. 4–12초: «합정역» 장소 카드에서 픽업을 누르고, 폰 전체가 옆으로 넘어가 «홍대입구역» 장소 카드에서 픽업을 누른다 */}
      <div style={{ ...FILL, transform: `translateX(${panned ? -PHONE_PAN_STEP : 0}px)`, transition: reduced ? 'none' : `transform ${SCENARIO_C_PAN_MS}ms ${EASE_OUT}` }}>
        <PhoneSlot
          side={SIDE}
          show={shown}
          reduced={reduced}
          layers={[layer(PILL_IDS, !places && !revealed), layer(REVEAL_IDS, !places && revealed), layer(HAP_IDS, places)]}
          view={pillView}
        />
        <PhoneSlot side={SIDE} dx={PHONE_PAN_STEP} show={shown} reduced={reduced} layers={[layer(HONG_IDS, places)]} view={phoneView(HONG_IDS)} />
      </div>
      {dot(S22_DOT_AT, S22_REVEAL_AT, pillAt)}
      {dot(S22_DOT1_AT, S22_DOT1_OUT_AT, hapAt)}
      {dot(S22_DOT2_AT, S22_DOT2_OUT_AT, hongAt)}
    </div>
  )
}

// ── ㉓ 믹스, 반셔터 간판 (21–33초 = 마디 안 0–12초) ──────────────────────────
const S23_THREE_AT = 2000
const S23_FIVE_AT = 4000
const S23_DOT_AT = 6000
const S23_DOT_OUT_AT = 7600
const S23_RESULT_AT = 8000

export function ScenarioScene23({ t: time, reduced }: SceneProps) {
  const result = reduced || time >= S23_RESULT_AT
  const five = time >= S23_FIVE_AT
  const view = phoneView(MIX_5)
  const mixAt = screenPoint(SIDE, view, targetRatio('combine-5', 'mixButton'))
  return (
    <div style={FILL}>
      {/* 폰 밖 큰 글자는 두지 않는다 — 이 마디는 화면만 바뀌고 폰은 자리를 지킨다 */}
      <PhoneSlot
        side={SIDE}
        show={reduced || time >= PANEL_IN_AT}
        reduced={reduced}
        layers={[
          layer(MIX_1, !result && time < S23_THREE_AT),
          layer(MIX_3, !result && time >= S23_THREE_AT && !five),
          layer(MIX_5, !result && five),
          layer(MIX_RESULT, result),
        ]}
        view={view}
      />
      <Dot time={time} start={S23_DOT_AT} end={S23_DOT_OUT_AT} from={{ x: mixAt.x + DOT_FROM_OFFSET.x, y: mixAt.y + DOT_FROM_OFFSET.y }} to={mixAt} moveMs={DOT_MOVE} reduced={reduced} />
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
