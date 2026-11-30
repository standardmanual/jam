'use client'

import type { CSSProperties, ReactNode } from 'react'
import { d } from '@/lib/i18n'
import { BadgeRevealCarousel } from '@/components/ui/BadgeRevealCarousel'
import { Camera } from '../IntroStage'
import {
  CAMERA,
  EASE_OUT,
  MENU_MID_PANEL_HEIGHT,
  MENU_TEXT_BOX,
  SCENARIO_BIG_LEFT,
  SCENARIO_GAUGE_BOX,
  SCENARIO_MISSION_PANEL_HEIGHT,
  SCENARIO_MISSION_ZOOM,
  SCENARIO_NEWS_LEFT,
  SCENARIO_NEWS_PANEL_HEIGHT,
  SCENARIO_NEWS_SCALE,
  SCENARIO_ZOOM,
  STAGE_HEIGHT,
  STAGE_WIDTH,
} from '../introConfig'
import { DEMO_CHAPTER, DEMO_CHAPTER_FULL, DEMO_CHAPTER_NEXT, DEMO_CHECKIN_REVEAL_CENTER, DEMO_CHECKIN_REVEAL_ITEMS } from '../demoData'
import { BlurIn } from '../motion/BlurIn'
import { TapDot } from '../motion/TapDot'
import { TypeText } from '../motion/TypeText'
import { WordSwap } from '../motion/WordSwap'
import { CheckinPanel, FeedPanel, Gauge, MissionDetailPanel, NewsPanel, TodayPanel } from './menuPanels'
import { CAROUSEL_BOX, type SceneDefinition, type SceneProps } from './openScenes'

/**
 * 시나리오 D 마디 ⑬~⑯(티켓 20261130_1926). 시간축은 상위 티켓 20261130_1514 스토리보드 «D. 푸드트럭이 떴다!» 표다(⑬ 11초, ⑭ 9초, ⑮ 12초, ⑯ 6초).
 * 판 안 모습은 menuPanels가 그리고, 이 파일은 시각에 따른 상태·카메라·큰 글자 자리만 정한다. 큰 글자는 판 밖 레이어(--foreground-on-page)다.
 * 움직임 줄이기에서는 각 마디가 마지막 상태로 정지한다(⑬은 «참가» 눌림 직전의 미션 상세, ⑭는 획득 캐러셀, ⑮는 «미션 완료»+«챕터 2», ⑯은 «파트너 브랜드 혜택»).
 */

const bigText: CSSProperties = { color: 'var(--foreground-on-page)', lineHeight: 1.3 }
const FILL = { position: 'absolute', inset: 0 } as const
const BIG_CLASS = 'flex flex-col justify-center text-2xl font-extrabold whitespace-nowrap break-keep'
const BIG_LEFT_BOX: CSSProperties = { ...bigText, position: 'absolute', top: 0, bottom: 0, left: SCENARIO_BIG_LEFT }
const PANEL_RISE_PX = 120
const RISE_MS = 600
const ZOOM_MS = 700
const DOT_START_Y = 120

interface Point {
  x: number
  y: number
}

/** 판이 아래에서 올라오고(risen) 흐려지며 빠진다(gone) */
function Rise({ risen, gone, reduced, children }: { risen: boolean; gone: boolean; reduced: boolean; children: ReactNode }) {
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: '100%',
        transform: `translateY(${risen ? 0 : PANEL_RISE_PX}px)`,
        opacity: risen ? 1 : 0,
        transition: reduced ? 'none' : `transform ${RISE_MS}ms ${EASE_OUT}, opacity ${RISE_MS}ms ${EASE_OUT}`,
      }}
    >
      <BlurIn show={!gone} reduced={reduced}>
        {children}
      </BlurIn>
    </div>
  )
}

/** 중경 카메라 안에서 판을 더 당긴다: 판 좌표의 center가 무대 좌표 target에 오도록 옮기고 SCENARIO_ZOOM배 한다 */
function zoomStyle(on: boolean, center: Point, target: Point, reduced: boolean): CSSProperties {
  const k = on ? SCENARIO_ZOOM : 1
  const tx = on ? (target.x - CAMERA.mid.x) / CAMERA.mid.scale - k * center.x : 0
  const ty = on ? (target.y - CAMERA.mid.y) / CAMERA.mid.scale - k * center.y : 0
  return {
    position: 'absolute',
    left: 0,
    top: 0,
    width: '100%',
    transformOrigin: '0 0',
    transform: `translate(${tx}px, ${ty}px) scale(${k})`,
    transition: reduced ? 'none' : `transform ${ZOOM_MS}ms ${EASE_OUT}`,
  }
}

interface DotProps {
  time: number
  start: number
  end: number
  from: Point
  to: Point
  moveMs: number
  reduced: boolean
}

/** 손가락 점: start부터 end 전까지 보인다. 움직임 줄이기에서는 그리지 않는다 */
function Dot({ time, start, end, from, to, moveMs, reduced }: DotProps) {
  if (reduced) return null
  return <TapDot elapsedMs={time >= start && time < end ? time - start : -1} from={from} to={to} moveMs={moveMs} reduced={reduced} />
}

/** 눌림 구간(ms) 안인가 */
const within = (time: number, at: number, ms: number) => time >= at && time < at + ms
const PRESS_HOLD_MS = 300

// ── ⑬ 푸드트럭이 떴다! (0–11초) ─────────────────────────────────────────────
const S13_TYPE_AT = 300
const S13_TEXT_OUT_AT = 3000
const S13_FEED_ZOOM_AT = 4600
const S13_FEED_DOT_AT = 5400
const S13_FEED_DOT_MOVE = 500
const S13_FEED_DOT_OUT_AT = 6600
const S13_MISSION_AT = 7000
const S13_BLUR_OUT_AT = 8800
const S13_JOIN_DOT_AT = 9400
const S13_JOIN_DOT_MOVE = 500
const S13_JOIN_DOT_OUT_AT = 10600
/** 판 좌표: 스크롤 뒤 피드 카드 가운데 / «참가» 단추 가운데 */
const FEED_CARD_CENTER: Point = { x: 215, y: 196 }
const FEED_ZOOM_TARGET: Point = { x: 250, y: STAGE_HEIGHT / 2 }
/** «참가» 글자를 가리지 않도록 단추 가운데에서 오른쪽으로 비껴 누른다 */
const JOIN_POINT: Point = { x: 215 + 110, y: SCENARIO_MISSION_PANEL_HEIGHT - 40 }

export function ScenarioScene13({ t: time, reduced }: SceneProps) {
  const feedOn = !reduced && time >= S13_TEXT_OUT_AT
  const zoomed = time >= S13_FEED_ZOOM_AT
  const feedPressAt = S13_FEED_DOT_AT + S13_FEED_DOT_MOVE
  const joinPressAt = S13_JOIN_DOT_AT + S13_JOIN_DOT_MOVE
  const missionOn = reduced || time >= S13_MISSION_AT
  return (
    <div style={FILL}>
      <BlurIn show={!reduced && time >= S13_TYPE_AT && time < S13_TEXT_OUT_AT} reduced={reduced} className={BIG_CLASS} style={BIG_LEFT_BOX}>
        <TypeText text={d.intro.scenarioD.titleBig} elapsedMs={time - S13_TYPE_AT} reduced={reduced} />
      </BlurIn>

      <Camera distance="mid" reduced={reduced}>
        {!reduced && (
        <Rise risen={feedOn} gone={time >= S13_MISSION_AT} reduced={reduced}>
          <div style={zoomStyle(zoomed, FEED_CARD_CENTER, FEED_ZOOM_TARGET, reduced)}>
            <FeedPanel height={MENU_MID_PANEL_HEIGHT} reduced={reduced} scrolled={zoomed} pressed={within(time, feedPressAt, PRESS_HOLD_MS)} />
            <Dot
              time={time}
              start={S13_FEED_DOT_AT}
              end={S13_FEED_DOT_OUT_AT}
              from={{ x: FEED_CARD_CENTER.x + 120, y: FEED_CARD_CENTER.y + 140 }}
              to={{ x: FEED_CARD_CENTER.x, y: FEED_CARD_CENTER.y + 20 }}
              moveMs={S13_FEED_DOT_MOVE}
              reduced={reduced}
            />
          </div>
        </Rise>
        )}
        <div style={{ position: 'absolute', left: 0, top: 0, width: '100%', transformOrigin: '0 0', transform: `scale(${SCENARIO_MISSION_ZOOM})` }}>
          <BlurIn show={missionOn} reduced={reduced}>
            <MissionDetailPanel
              height={SCENARIO_MISSION_PANEL_HEIGHT}
              reduced={reduced}
              othersShown={reduced || time < S13_BLUR_OUT_AT}
              pressed={within(time, joinPressAt, PRESS_HOLD_MS)}
            />
          </BlurIn>
          <Dot
            time={time}
            start={S13_JOIN_DOT_AT}
            end={S13_JOIN_DOT_OUT_AT}
            from={{ x: JOIN_POINT.x + 90, y: JOIN_POINT.y - DOT_START_Y }}
            to={JOIN_POINT}
            moveMs={S13_JOIN_DOT_MOVE}
            reduced={reduced}
          />
        </div>
      </Camera>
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
const PILL_POINT: Point = { x: 322, y: 28 }

export function ScenarioScene14({ t: time, reduced }: SceneProps) {
  const pressAt = S14_DOT_AT + S14_DOT_MOVE
  const panelOn = !reduced && time >= S14_TEXT_OUT_AT
  return (
    <div style={FILL}>
      <BlurIn show={!reduced && time >= S14_TEXT_AT && time < S14_TEXT_OUT_AT} reduced={reduced} className={BIG_CLASS} style={BIG_LEFT_BOX}>
        <span>
          {d.intro.scenarioD.passPhrase} <WordSwap words={d.intro.scenarioD.passWords} elapsedMs={time - S14_WORD_AT} reduced={reduced} />
        </span>
      </BlurIn>

      {!reduced && (
      <Camera distance={time >= S14_NEAR_AT ? 'near' : 'mid'} reduced={reduced}>
        <Rise risen={panelOn} gone={time >= S14_RESULT_AT} reduced={reduced}>
          <TodayPanel
            mode="menu"
            height={MENU_MID_PANEL_HEIGHT}
            reduced={reduced}
            syncPressed={within(time, pressAt, PRESS_HOLD_MS)}
            syncLoading={time >= pressAt}
          />
          <Dot
            time={time}
            start={S14_DOT_AT}
            end={S14_RESULT_AT}
            from={{ x: PILL_POINT.x + 6, y: PILL_POINT.y + DOT_START_Y }}
            to={PILL_POINT}
            moveMs={S14_DOT_MOVE}
            reduced={reduced}
          />
        </Rise>
      </Camera>
      )}

      {/* 결과: 획득 캐러셀. 가운데 «광화문광장» 체크인 배지, 좌우는 흐린 이웃 카드(판 안 표시 변형) */}
      <div style={{ position: 'absolute', ...CAROUSEL_BOX, left: (STAGE_WIDTH - CAROUSEL_BOX.width) / 2 }}>
        <BlurIn show={reduced || time >= S14_RESULT_AT} reduced={reduced} style={{ position: 'relative', width: '100%', height: '100%' }}>
          <BadgeRevealCarousel
            open
            contained
            index={DEMO_CHECKIN_REVEAL_CENTER}
            items={DEMO_CHECKIN_REVEAL_ITEMS}
            cardWidth={200}
            className="rounded-2xl"
            style={{ background: 'var(--backdrop)' }}
          />
        </BlurIn>
      </div>
    </div>
  )
}

// ── ⑮ 그 자리에서만 · 소식과 챕터 (20–32초 = 마디 안 0–12초) ──────────────────
const S15_NEWS_AT = 6000
const S15_CARD_AT = 600
const S15_ZOOM_AT = 1500
const S15_TEXT_AT = 1800
const S15_DOT_AT = 2400
const S15_DOT_MOVE = 600
const S15_DOT_OUT_AT = 3800
const S15_ROW_FIRST_AT = 200
const S15_ROW_STEP_MS = 1200
const S15_FILL_AT = S15_ROW_FIRST_AT + 3 * S15_ROW_STEP_MS + 100
const S15_CHAPTER_AT = S15_FILL_AT + 1100
/** 판 좌표: 장소 카드 가운데 / 카드 안 «픽업» 단추 가운데 */
const POI_CARD_CENTER: Point = { x: 215, y: 264 }
const POI_ZOOM_TARGET: Point = { x: 200, y: STAGE_HEIGHT / 2 }
const PICKUP_POINT: Point = { x: 350, y: 284 }

export function ScenarioScene15({ t: time, reduced }: SceneProps) {
  const rows = d.intro.scenarioD.newsRows
  const bt = time - S15_NEWS_AT
  const rowCount = reduced ? rows.length : Math.max(0, Math.min(rows.length, Math.floor((bt - S15_ROW_FIRST_AT) / S15_ROW_STEP_MS) + 1))
  const gauge = reduced || bt >= S15_CHAPTER_AT ? DEMO_CHAPTER_NEXT : bt >= S15_FILL_AT ? DEMO_CHAPTER_FULL : DEMO_CHAPTER
  const pressAt = S15_DOT_AT + S15_DOT_MOVE
  const newsTop = (STAGE_HEIGHT - SCENARIO_NEWS_PANEL_HEIGHT * SCENARIO_NEWS_SCALE) / 2
  return (
    <div style={FILL}>
      {/* 20–26초: 체크인 판 → 장소 카드 근경, 한정 아이템 배지 «픽업». 움직임 줄이기에서는 이 구간을 건너뛰고 마지막 상태(26–32초)만 둔다 */}
      {!reduced && (
        <>
          <Camera distance="mid" reduced={reduced}>
            <div style={{ position: 'absolute', left: 0, top: 0, width: '100%' }}>
              <BlurIn show={time < S15_NEWS_AT} reduced={reduced}>
                <div style={zoomStyle(time >= S15_ZOOM_AT, POI_CARD_CENTER, POI_ZOOM_TARGET, reduced)}>
                  <CheckinPanel
                    height={MENU_MID_PANEL_HEIGHT}
                    reduced={reduced}
                    pressedIndex={0}
                    cardUp={time >= S15_CARD_AT}
                    card="limited"
                    pickupPressed={within(time, pressAt, PRESS_HOLD_MS)}
                  />
                  <Dot
                    time={time}
                    start={S15_DOT_AT}
                    end={S15_DOT_OUT_AT}
                    from={{ x: PICKUP_POINT.x + 20, y: PICKUP_POINT.y + DOT_START_Y }}
                    to={PICKUP_POINT}
                    moveMs={S15_DOT_MOVE}
                    reduced={reduced}
                  />
                </div>
              </BlurIn>
            </div>
          </Camera>
          <BlurIn
            show={time >= S15_TEXT_AT && time < S15_NEWS_AT}
            reduced={reduced}
            className={BIG_CLASS}
            style={{ ...bigText, position: 'absolute', top: 0, bottom: 0, ...MENU_TEXT_BOX }}
          >
            {d.intro.scenarioD.onlyThere}
          </BlurIn>
        </>
      )}

      {/* 26–32초: 왼쪽 소식 판, 오른쪽 챕터 게이지 */}
      <BlurIn show={reduced || time >= S15_NEWS_AT} reduced={reduced} style={FILL}>
        <div
          style={{
            position: 'absolute',
            left: SCENARIO_NEWS_LEFT,
            top: newsTop,
            width: 'var(--app-max-width)',
            transformOrigin: '0 0',
            transform: `scale(${SCENARIO_NEWS_SCALE})`,
          }}
        >
          <NewsPanel height={SCENARIO_NEWS_PANEL_HEIGHT} shownCount={rowCount} reduced={reduced} />
        </div>
        <div aria-hidden="true" inert style={{ position: 'absolute', top: 0, bottom: 0, display: 'flex', alignItems: 'center', ...SCENARIO_GAUGE_BOX }}>
          <Gauge value={gauge} />
        </div>
      </BlurIn>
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
