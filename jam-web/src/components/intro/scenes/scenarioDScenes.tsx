'use client'

import type { CSSProperties, ReactNode } from 'react'
import { d } from '@/lib/i18n'
import { firstAvailable, targetRatio, type CaptureId } from '@/lib/introCapture/captureMeta'
import { Camera } from '../IntroStage'
import { MENU_TEXT_BOX, SCENARIO_BIG_LEFT } from '../introConfig'
import { BlurIn } from '../motion/BlurIn'
import { TypeText } from '../motion/TypeText'
import { WordSwap } from '../motion/WordSwap'
import type { SceneDefinition, SceneProps } from './openScenes'
import { BIG_CLASS, DOT_START_Y, Dot, FILL, GaugePanel, PANEL_IN_AT, bigText, layer, midPanel, midView, type Point } from './sceneKit'

/**
 * 시나리오 D 마디 ⑬~⑯(티켓 20261130_1926, 판은 실제 화면 캡처로 교체 — 티켓 20261201_0201 C-3). 시간축은 상위 티켓 20261130_1514 스토리보드 «D. 푸드트럭이 떴다!» 표다(⑬ 11초, ⑭ 9초, ⑮ 12초, ⑯ 6초).
 * 판은 캡처 이미지(`public/intro/captures`)와 좌표(`targets.meta.json`)로 그리고, 이 파일은 시각에 따른 상태·점·확대 중심·큰 글자 자리만 정한다.
 * 캡처가 없으면 글자 없는 빈 판 틀과 판 가운데 좌표로 물러선다. 큰 글자는 판 밖 레이어(--foreground-on-page)다.
 * 움직임 줄이기에서는 각 마디가 마지막 상태 캡처로 정지한다(⑬은 «참가» 눌림, ⑭는 획득 연출, ⑮는 «미션 완료»+«챕터 2», ⑯은 «파트너 브랜드 혜택»).
 */

const BIG_LEFT_BOX: CSSProperties = { ...bigText, position: 'absolute', top: 0, bottom: 0, left: SCENARIO_BIG_LEFT }
const RIGHT_BOX: CSSProperties = { ...bigText, position: 'absolute', top: 0, bottom: 0, ...MENU_TEXT_BOX }

/** 판 하나(중경 카메라 왼쪽). 점은 판 좌표라 같은 카메라 안에 놓인다 */
function CaptureStage({ show, camera = 'mid', reduced, panel, dots }: { show: boolean; camera?: 'mid' | 'near'; reduced: boolean; panel: ReactNode; dots?: ReactNode }) {
  return (
    <Camera distance={camera} reduced={reduced}>
      <BlurIn show={show} reduced={reduced}>
        {panel}
      </BlurIn>
      {dots}
    </Camera>
  )
}

// ── ⑬ 푸드트럭이 떴다! (0–11초) ─────────────────────────────────────────────
const S13_TYPE_AT = 300
const S13_TEXT_OUT_AT = 3000
const S13_FEED_DOT_AT = 5400
const S13_FEED_DOT_MOVE = 500
const S13_FEED_DOT_OUT_AT = 6600
const S13_MISSION_AT = 7000
const S13_JOIN_DOT_AT = 9400
const S13_JOIN_DOT_MOVE = 500
const S13_JOIN_DOT_OUT_AT = 10600
const S13_PRESSED_AT = S13_JOIN_DOT_AT + S13_JOIN_DOT_MOVE
const S13_FROM_OFFSET = { x: 110, y: 140 }

export function ScenarioScene13({ t: time, reduced }: SceneProps) {
  const onMission = reduced || time >= S13_MISSION_AT
  const pressed = reduced || time >= S13_PRESSED_AT
  const todayView = midView(['today'], { id: 'today', name: 'todayFeedCard' })
  const missionView = midView(['mission-default', 'mission-pressed'], { id: 'mission-default', name: 'missionJoinButton' })
  const view = onMission ? missionView : todayView
  const feedAt = todayView.at(targetRatio('today', 'todayFeedCard'))
  const joinAt = missionView.at(targetRatio('mission-default', 'missionJoinButton'))
  const dot = (start: number, end: number, to: Point, moveMs: number) => (
    <Dot time={time} start={start} end={end} from={{ x: to.x + S13_FROM_OFFSET.x, y: to.y + S13_FROM_OFFSET.y }} to={to} moveMs={moveMs} reduced={reduced} />
  )
  return (
    <div style={FILL}>
      <BlurIn show={!reduced && time >= S13_TYPE_AT && time < S13_TEXT_OUT_AT} reduced={reduced} className={BIG_CLASS} style={BIG_LEFT_BOX}>
        <TypeText text={d.intro.scenarioD.titleBig} elapsedMs={time - S13_TYPE_AT} reduced={reduced} />
      </BlurIn>
      <CaptureStage
        show={reduced || time >= S13_TEXT_OUT_AT}
        reduced={reduced}
        panel={midPanel([layer(['today'], !onMission), layer(['mission-default'], onMission && !pressed), layer(['mission-pressed'], pressed)], view, reduced)}
        dots={
          <>
            {dot(S13_FEED_DOT_AT, S13_FEED_DOT_OUT_AT, feedAt, S13_FEED_DOT_MOVE)}
            {dot(S13_JOIN_DOT_AT, S13_JOIN_DOT_OUT_AT, joinAt, S13_JOIN_DOT_MOVE)}
          </>
        }
      />
    </div>
  )
}

// ── ⑭ 광화문광장을 지나서 달리면 (11–20초 = 마디 안 0–9초) ────────────────────
const S14_TEXT_AT = 100
const S14_WORD_AT = 1000
const S14_TEXT_OUT_AT = 3000
const S14_NEAR_AT = 3400
const S14_DOT_AT = 3900
const S14_DOT_MOVE = 600
const S14_RESULT_AT = 6000

export function ScenarioScene14({ t: time, reduced }: SceneProps) {
  const pressAt = S14_DOT_AT + S14_DOT_MOVE
  const result = reduced || time >= S14_RESULT_AT
  const running = !reduced && time >= pressAt && !result
  const camera = !reduced && time >= S14_NEAR_AT && !result ? 'near' : 'mid'
  const syncView = midView(['today'], { id: 'today', name: 'syncButton' }, 0, { x: 0.8, y: 0.25 })
  const view = result ? midView(['sync-reveal'], null) : syncView
  const to = syncView.at(targetRatio('today', 'syncButton'))
  return (
    <div style={FILL}>
      <BlurIn show={!reduced && time >= S14_TEXT_AT && time < S14_TEXT_OUT_AT} reduced={reduced} className={BIG_CLASS} style={BIG_LEFT_BOX}>
        <span>
          {d.intro.scenarioD.passPhrase} <WordSwap words={d.intro.scenarioD.passWords} elapsedMs={time - S14_WORD_AT} reduced={reduced} />
        </span>
      </BlurIn>
      <CaptureStage
        show={reduced || time >= S14_TEXT_OUT_AT}
        camera={camera}
        reduced={reduced}
        panel={midPanel([layer(['today'], !running && !result), layer(['sync-running'], running), layer(['sync-reveal'], result)], view, reduced)}
        dots={<Dot time={time} start={S14_DOT_AT} end={S14_RESULT_AT} from={{ x: to.x + 6, y: to.y + DOT_START_Y }} to={to} moveMs={S14_DOT_MOVE} reduced={reduced} />}
      />
    </div>
  )
}

// ── ⑮ 그 자리에서만 · 소식과 챕터 (20–32초 = 마디 안 0–12초) ──────────────────
const S15_NEWS_AT = 6000
const S15_TEXT_AT = 1800
const S15_DOT_AT = 2400
const S15_DOT_MOVE = 600
const S15_DOT_OUT_AT = 3800
const S15_ROW_FIRST_AT = 200
const S15_ROW_STEP_MS = 1200
const S15_FILL_AT = S15_ROW_FIRST_AT + 3 * S15_ROW_STEP_MS + 100
const S15_CHAPTER_AT = S15_FILL_AT + 1100
const NEWS_IDS = ['news-1', 'news-2', 'news-3', 'news-4'] as const satisfies readonly CaptureId[]
const GAUGE_IDS = ['gauge-start', 'gauge-full', 'gauge-next'] as const satisfies readonly CaptureId[]
const POI_IDS = ['map-poi-limited', 'poi-limited'] as const satisfies readonly CaptureId[]

export function ScenarioScene15({ t: time, reduced }: SceneProps) {
  const bt = time - S15_NEWS_AT
  const newsOn = reduced || time >= S15_NEWS_AT
  const rowCount = reduced ? NEWS_IDS.length : Math.max(1, Math.min(NEWS_IDS.length, Math.floor((bt - S15_ROW_FIRST_AT) / S15_ROW_STEP_MS) + 1))
  const gauge = reduced || bt >= S15_CHAPTER_AT ? 2 : bt >= S15_FILL_AT ? 1 : 0
  const poiId = firstAvailable(POI_IDS) ?? POI_IDS[1]
  const poiView = midView(POI_IDS, { id: poiId, name: 'poiPickupButton' })
  const newsView = midView([NEWS_IDS[0]], null)
  const to = poiView.at(targetRatio(poiId, 'poiPickupButton'))
  return (
    <div style={FILL}>
      {/* 0–6초: 장소 카드(지도 캡처가 있으면 지도 위 장소 카드), 한정 아이템 배지를 누른다. 움직임 줄이기에서는 이 구간을 건너뛴다 */}
      {!reduced && time < S15_NEWS_AT && (
        <>
          <CaptureStage
            show={time >= PANEL_IN_AT}
            reduced={reduced}
            panel={midPanel([layer(POI_IDS, true)], poiView, reduced)}
            dots={<Dot time={time} start={S15_DOT_AT} end={S15_DOT_OUT_AT} from={{ x: to.x + 20, y: to.y + DOT_START_Y }} to={to} moveMs={S15_DOT_MOVE} reduced={reduced} />}
          />
          <BlurIn show={time >= S15_TEXT_AT} reduced={reduced} className={BIG_CLASS} style={RIGHT_BOX}>
            {d.intro.scenarioD.onlyThere}
          </BlurIn>
        </>
      )}

      {/* 6–12초: 왼쪽 소식 캡처(1/4 → 미션 완료가 쌓임), 오른쪽 챕터 게이지 캡처(가득 참 → 챕터 2) */}
      {newsOn && (
        <BlurIn show reduced={reduced} style={FILL}>
          <Camera distance="mid" reduced={reduced}>
            {midPanel(
              NEWS_IDS.map((id, i) => layer([id], i === rowCount - 1)),
              newsView,
              reduced,
            )}
          </Camera>
          <GaugePanel ids={GAUGE_IDS} shown={gauge} reduced={reduced} />
        </BlurIn>
      )}
    </div>
  )
}

// ── ⑯ 네 번 모두 만나면, 파트너 브랜드 혜택 (32–38초 = 마디 안 0–6초) ──────────
const S16_PHRASE_AT = 300
const S16_WORD_AT = 1500

export function ScenarioScene16({ t: time, reduced }: SceneProps) {
  return (
    <div style={FILL}>
      <BlurIn show={reduced || time >= S16_PHRASE_AT} reduced={reduced} className={BIG_CLASS} style={BIG_LEFT_BOX}>
        <span>{d.intro.scenarioD.meetPhrase}</span>
        <WordSwap words={d.intro.scenarioD.benefitWords} elapsedMs={time - S16_WORD_AT} reduced={reduced} />
      </BlurIn>
    </div>
  )
}

/** 마디 ⑬ 11초 + ⑭ 9초 + ⑮ 12초 + ⑯ 6초 = 38초. 위치 표시는 «푸드트럭 · n/4» */
const positionName = d.intro.scenarioD.positionName
export const SCENARIO_D_SCENES: readonly SceneDefinition[] = [
  { id: 'scenario-1', chapterId: 'scenario', positionName, durationMs: 11000, Component: ScenarioScene13 },
  { id: 'scenario-2', chapterId: 'scenario', positionName, durationMs: 9000, Component: ScenarioScene14 },
  { id: 'scenario-3', chapterId: 'scenario', positionName, durationMs: 12000, Component: ScenarioScene15 },
  { id: 'scenario-4', chapterId: 'scenario', positionName, durationMs: 6000, Component: ScenarioScene16 },
]
