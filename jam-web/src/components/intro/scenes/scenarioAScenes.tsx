'use client'

import type { CSSProperties } from 'react'
import { d } from '@/lib/i18n'
import { NameCursor, type NameCursorTone } from '@/components/ui/NameCursor'
import { targetRatio, type CaptureId } from '@/lib/introCapture/captureMeta'
import { EASE_OUT, PHONE_PAN_STEP, PHONE_TOP, PHONE_WIDTH, SCENARIO_A_CLOSE_SWAP_MS, SCENARIO_A_CURSOR_MS, SCENARIO_A_OPEN_SWAP_MS, SCENARIO_A_PAN_MS, SCENARIO_BIG_LEFT } from '../introConfig'
import { BlurIn } from '../motion/BlurIn'
import { EmphasisText } from '../motion/emphasis'
import { WordSwap } from '../motion/WordSwap'
import type { SceneDefinition, SceneProps } from './openScenes'
import { BIG_CLASS, DOT_FROM_OFFSET, DOT_MOVE, Dot, FILL, PANEL_IN_AT, PhoneSlot, bigText, layer, phoneLeft, phoneView, screenPoint, textBoxStyle, type PhoneSide, type Point } from './sceneKit'

/**
 * 시나리오 A 마디 ㉕~㉘(티켓 20261201_1256, 폰 목업 — 티켓 20261201_1850 C-7). 실제 미션 «드랍하고, 픽업하고, 이어가기»와 실제 장소 «남산»·«북악산»의 아이템 «종이 버스표» 이어달리기를 실제 화면 캡처로 보여 준다.
 * 시간축은 티켓 「새 스토리보드」 표다(㉕ 8초, ㉖ 12초, ㉗ 10초, ㉘ 8초 = 38초). 서비스 화면은 폰 목업 안에 캡처 한 장을 폭 100%로 통째로 놓고(폰은 왼쪽에 고정),
 * 이 파일은 시각에 따른 상태·점·이름표·큰 글자 자리만 정한다. 캡처가 없으면 글자 없는 빈 폰 화면과 화면 가운데 좌표로 물러선다.
 * 움직임 줄이기에서는 각 마디가 마지막 상태로 정지한다(㉕는 «참가» 눌림 미션 상세와 큰 글자, ㉖은 드랍 뒤 내 아이템 카드, ㉗은 소식, ㉘은 마지막 문구). 점·이름표는 그리지 않는다.
 */

const s = d.intro.scenarioA
const BIG_LEFT_BOX: CSSProperties = { ...bigText, position: 'absolute', top: 0, bottom: 0, left: SCENARIO_BIG_LEFT }
/** 폰 자리(마디 안에서 고정) */
const SIDE: PhoneSide = 'left'
/** 이름표 커서는 폰 오른쪽 위 바깥에서 들어와 아이템 자리로 가고, 같은 쪽으로 나간다(무대 좌표) */
const CURSOR_START: Point = { x: phoneLeft(SIDE) + PHONE_WIDTH + 24, y: PHONE_TOP + 24 }
const CURSOR_EXIT: Point = { x: phoneLeft(SIDE) + PHONE_WIDTH + 44, y: PHONE_TOP + 8 }

const dotAt = (time: number, start: number, end: number, to: Point, reduced: boolean) => (
  <Dot time={time} start={start} end={end} from={{ x: to.x + DOT_FROM_OFFSET.x, y: to.y + DOT_FROM_OFFSET.y }} to={to} moveMs={DOT_MOVE} reduced={reduced} />
)

/** 다른 사람의 이름표 커서: appearAt에 나타나 inAt에 아이템 자리로 옮겨 가고, outAt에 빠져나가 goneAt에 사라진다. 움직임 줄이기에서는 그리지 않는다 */
function Cursor({ time, appearAt, inAt, outAt, goneAt, to, tone, name, reduced }: { time: number; appearAt: number; inAt: number; outAt: number; goneAt: number; to: Point; tone: NameCursorTone; name: string; reduced: boolean }) {
  if (reduced || time < appearAt || time >= goneAt) return null
  const at = time >= outAt ? CURSOR_EXIT : time >= inAt ? to : CURSOR_START
  return (
    <BlurIn show={time < outAt} reduced={reduced} style={{ position: 'absolute', left: 0, top: 0 }}>
      <div className="absolute left-0 top-0 pointer-events-none" style={{ transform: `translate(${at.x}px, ${at.y}px)`, transition: `transform ${SCENARIO_A_CURSOR_MS}ms ${EASE_OUT}` }}>
        <NameCursor tone={tone} name={name} />
      </div>
    </BlurIn>
  )
}

const MISSION_DEFAULT = ['relay-mission-default'] as const satisfies readonly CaptureId[]
const MISSION_PRESSED = ['relay-mission-pressed'] as const satisfies readonly CaptureId[]
const NAMSAN_EMPTY = ['relay-poi-namsan-empty'] as const satisfies readonly CaptureId[]
const NAMSAN = ['relay-poi-namsan'] as const satisfies readonly CaptureId[]
const PICKUP_SHEET = ['relay-pickup-sheet'] as const satisfies readonly CaptureId[]
const BUKAK_EMPTY = ['relay-poi-bukak-empty'] as const satisfies readonly CaptureId[]
const DROP_SHEET = ['relay-drop-sheet'] as const satisfies readonly CaptureId[]
const BUKAK_MINE = ['relay-poi-bukak-mine'] as const satisfies readonly CaptureId[]
const NEWS = ['relay-news'] as const satisfies readonly CaptureId[]

// ── ㉕ 혼자 이기는 달리기 말고, 함께 잇는 달리기 (0–8초) ─────────────────────
const S25_TEXT_AT = 300
const S25_TEXT_OUT_AT = 3600
const S25_PANEL_AT = 4000
const S25_DOT_AT = 5400
const S25_PRESSED_AT = S25_DOT_AT + DOT_MOVE
const S25_DOT_OUT_AT = 7400

export function ScenarioScene25({ t: time, reduced }: SceneProps) {
  const pressed = reduced || time >= S25_PRESSED_AT
  const joinView = phoneView(MISSION_DEFAULT)
  const joinAt = screenPoint(SIDE, joinView, targetRatio('relay-mission-default', 'missionJoinButton'))
  // 누르면 «참가 확정» 칸이 펼쳐져 페이지가 더 내려간다. 눌림 캡처는 같은 폰 화면에 겹쳐 바뀐다
  return (
    <div style={FILL}>
      {/* 0–4초: 폰 없이 큰 글자가 왼쪽에서 바뀐다. 4초부터 폰이 올라오고 큰 글자는 물러난다. 움직임 줄이기는 폰 반대편(오른쪽)에 둔다 */}
      <BlurIn show={!reduced && time >= S25_TEXT_AT && time < S25_TEXT_OUT_AT} reduced={reduced} className={BIG_CLASS} style={BIG_LEFT_BOX}>
        <WordSwap words={s.openWords} elapsedMs={time - S25_TEXT_AT} intervalMs={SCENARIO_A_OPEN_SWAP_MS} reduced={reduced} />
      </BlurIn>
      {reduced && (
        <div className={BIG_CLASS} style={textBoxStyle(SIDE)}>
          <EmphasisText text={s.openWords[s.openWords.length - 1]} />
        </div>
      )}
      <PhoneSlot
        side={SIDE}
        show={reduced || time >= S25_PANEL_AT}
        reduced={reduced}
        layers={[layer(MISSION_DEFAULT, !pressed), layer(MISSION_PRESSED, pressed)]}
        view={joinView}
      />
      {dotAt(time, S25_DOT_AT, S25_DOT_OUT_AT, joinAt, reduced)}
    </div>
  )
}

// ── ㉖ 남산에서 픽업하고, 북악산에 드랍한다 (8–20초 = 마디 안 0–12초) ─────────
const S26_CURSOR_AT = 300
const S26_CURSOR_IN_AT = 700
const S26_DROP_AT = 1800
const S26_CURSOR_OUT_AT = 2800
const S26_CURSOR_GONE_AT = 3400
const S26_SHEET_AT = 3600
const S26_DOT_AT = 4600
const S26_PICKED_AT = S26_DOT_AT + DOT_MOVE
const S26_DOT_OUT_AT = 5800
const S26_PAN_AT = 6000
const S26_TEXT_AT = 7400
const S26_DROP_SHEET_AT = 7800
const S26_DOT2_AT = 8200
const S26_MINE_AT = S26_DOT2_AT + DOT_MOVE
const S26_DOT2_OUT_AT = 9400

export function ScenarioScene26({ t: time, reduced }: SceneProps) {
  const panned = reduced || time >= S26_PAN_AT
  // 남산 카드: 빈 카드 → «박민준»이 종이 버스표를 드랍 → 픽업 시트(일련번호) → 픽업 단추를 누르면 빈 카드
  const picked = time >= S26_PICKED_AT
  const sheet1 = !reduced && time >= S26_SHEET_AT && !picked
  const view = phoneView(NAMSAN)
  const itemAt = screenPoint(SIDE, view, targetRatio('relay-poi-namsan', 'poiPickupButton'))
  const pickupAt = screenPoint(SIDE, phoneView(PICKUP_SHEET), targetRatio('relay-pickup-sheet', 'poiSheetButton'))
  // 북악산 카드: 빈 카드 → 드랍 개체 선택 시트에서 종이 버스표를 고르면 내 아이템이 놓인 카드
  const mine = reduced || time >= S26_MINE_AT
  const sheet2 = !reduced && time >= S26_DROP_SHEET_AT && !mine
  const candidateAt = screenPoint(SIDE, phoneView(DROP_SHEET), targetRatio('relay-drop-sheet', 'poiDropCandidate'))
  const shown = reduced || time >= PANEL_IN_AT
  return (
    <div style={FILL}>
      {/* 폰 뒤에 깔리는 큰 글자. 장소 카드 폰이 옆으로 넘어올 때 폰이 글자 위를 지나간다 */}
      <BlurIn show={reduced || time >= S26_TEXT_AT} reduced={reduced} className={BIG_CLASS} style={textBoxStyle(SIDE)}>
        <EmphasisText text={s.farPhrase} />
      </BlurIn>
      <div style={{ ...FILL, transform: `translateX(${panned ? -PHONE_PAN_STEP : 0}px)`, transition: reduced ? 'none' : `transform ${SCENARIO_A_PAN_MS}ms ${EASE_OUT}` }}>
        <PhoneSlot
          side={SIDE}
          show={shown}
          reduced={reduced}
          layers={[
            layer(NAMSAN_EMPTY, reduced || time < S26_DROP_AT || picked),
            layer(NAMSAN, !reduced && time >= S26_DROP_AT && time < S26_SHEET_AT),
            layer(PICKUP_SHEET, sheet1),
          ]}
          view={view}
        />
        <PhoneSlot
          side={SIDE}
          dx={PHONE_PAN_STEP}
          show={shown}
          reduced={reduced}
          layers={[layer(BUKAK_EMPTY, !reduced && time < S26_DROP_SHEET_AT), layer(DROP_SHEET, sheet2), layer(BUKAK_MINE, mine)]}
          view={phoneView(BUKAK_MINE)}
        />
      </div>
      <Cursor time={time} appearAt={S26_CURSOR_AT} inAt={S26_CURSOR_IN_AT} outAt={S26_CURSOR_OUT_AT} goneAt={S26_CURSOR_GONE_AT} to={itemAt} tone="purple" name={s.people.dropper} reduced={reduced} />
      {dotAt(time, S26_DOT_AT, S26_DOT_OUT_AT, pickupAt, reduced)}
      {dotAt(time, S26_DOT2_AT, S26_DOT2_OUT_AT, candidateAt, reduced)}
    </div>
  )
}

// ── ㉗ 소가 픽업하면 소식이 쌓인다 (20–30초 = 마디 안 0–10초) ─────────────────
const S27_CURSOR_AT = 600
const S27_CURSOR_IN_AT = 1000
const S27_DOT_AT = 2200
const S27_PICKED_AT = S27_DOT_AT + DOT_MOVE
const S27_DOT_OUT_AT = 3600
const S27_CURSOR_OUT_AT = 3400
const S27_CURSOR_GONE_AT = 4000
const S27_NEWS_AT = 5200

export function ScenarioScene27({ t: time, reduced }: SceneProps) {
  const news = reduced || time >= S27_NEWS_AT
  const picked = time >= S27_PICKED_AT
  const view = phoneView(BUKAK_MINE)
  const itemAt = screenPoint(SIDE, view, targetRatio('relay-poi-bukak-mine', 'poiPickupButton'))
  return (
    <div style={FILL}>
      <PhoneSlot
        side={SIDE}
        show={reduced || time >= PANEL_IN_AT}
        reduced={reduced}
        layers={[layer(BUKAK_MINE, !news && !picked), layer(BUKAK_EMPTY, !news && picked), layer(NEWS, news)]}
        view={view}
      />
      <Cursor time={time} appearAt={S27_CURSOR_AT} inAt={S27_CURSOR_IN_AT} outAt={S27_CURSOR_OUT_AT} goneAt={S27_CURSOR_GONE_AT} to={itemAt} tone="yellow" name={s.people.picker} reduced={reduced} />
      {dotAt(time, S27_DOT_AT, S27_DOT_OUT_AT, itemAt, reduced)}
    </div>
  )
}

// ── ㉘ 가장 길게 이어진 이어달리기의 주자 모두에게 (30–38초 = 마디 안 0–8초) ───
const S28_TEXT_AT = 300

export function ScenarioScene28({ t: time, reduced }: SceneProps) {
  return (
    <div style={FILL}>
      <BlurIn show={reduced || time >= S28_TEXT_AT} reduced={reduced} className={BIG_CLASS} style={BIG_LEFT_BOX}>
        <WordSwap words={s.closingWords} elapsedMs={time - S28_TEXT_AT} intervalMs={SCENARIO_A_CLOSE_SWAP_MS} reduced={reduced} />
      </BlurIn>
    </div>
  )
}

/** 마디 ㉕ 8초 + ㉖ 12초 + ㉗ 10초 + ㉘ 8초 = 38초. 위치 표시는 «이어달리기 · n/4» */
const positionName = s.positionName
export const SCENARIO_A_SCENES: readonly SceneDefinition[] = [
  { id: 'scenario-a-1', chapterId: 'scenario', positionName, durationMs: 8000, Component: ScenarioScene25 },
  { id: 'scenario-a-2', chapterId: 'scenario', positionName, durationMs: 12000, Component: ScenarioScene26 },
  { id: 'scenario-a-3', chapterId: 'scenario', positionName, durationMs: 10000, Component: ScenarioScene27 },
  { id: 'scenario-a-4', chapterId: 'scenario', positionName, durationMs: 8000, Component: ScenarioScene28 },
]
