'use client'

import type { CSSProperties, ReactNode } from 'react'
import { d } from '@/lib/i18n'
import { NameCursor, type NameCursorTone } from '@/components/ui/NameCursor'
import { targetRect, type CaptureId } from '@/lib/introCapture/captureMeta'
import type { CaptureView } from '@/lib/introCapture/captureView'
import { EASE_OUT, PHONE_HEIGHT, PHONE_TOP, PHONE_WIDTH, STAGE_HEIGHT } from '../introConfig'
import { BlurIn } from '../motion/BlurIn'
import { EmphasisText } from '../motion/emphasis'
import { WordSwap } from '../motion/WordSwap'
import { CapturePanel } from './CapturePanel'
import type { SceneDefinition, SceneProps } from './openScenes'
import { FILL, PANEL_IN_AT, PhoneSlot, bigText, layer, phoneLeft, phoneTextBox, phoneView, screenPoint, textBoxStyle, type PhoneSide, type Point } from './sceneKit'

/**
 * 철학 마디 ③④⑤(티켓 20261130_1728, 판은 실제 화면 캡처로 교체 — 티켓 20261201_1446 C-5b, 폰 목업 — 티켓 20261201_1850 C-7). 시간축은 상위 티켓 20261130_1514 스토리보드 «철학 (15초)» 표다(마디당 5초).
 * 서비스 화면은 폰 목업 안에 캡처 한 장을 폭 100%로 통째로 놓는다(화면을 다시 조립하지 않는다). 이 파일은 위치·크기·간격·opacity·transform·transition만 쓰고 색·글자 값은 캡처 이미지가 가진다.
 * ③은 폰이 오른쪽·큰 글자가 왼쪽, ④⑤는 폰이 왼쪽·큰 글자가 오른쪽이다. 캡처가 없으면 글자 없는 빈 폰 화면으로 물러서고 큰 글자는 그대로 나온다.
 * 보이지 않는 동안의 폰·커서·글자·교체 낱말에는 inert와 aria-hidden을 건다.
 */

/** 보이지 않는 동안 탭 순서와 읽기에서 빠지는 감싸개 */
function Gate({ on, children, className, style }: { on: boolean; children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div inert={!on} aria-hidden={on ? undefined : true} className={className} style={style}>
      {children}
    </div>
  )
}

// ── 마디 ③ (0–5초): 실제 투데이(«진행» 칸 «Strava 동기화하면 시작해요»)가 흐려지며 물러나고 «새 운동 습관은» → «필요 없어요» ──
const S3_CARD_AT = 100
const S3_RECEDE_AT = 1000
const S3_RECEDE_MS = 1000
const S3_FIRST_AT = 1200
const S3_SECOND_AT = 3000
export const S3_RECEDED = { opacity: 0.25, scale: 0.92, blur: 6 }
const TODAY_IDS = ['today-strava'] as const satisfies readonly CaptureId[]

/** ③ 폰 자리(오른쪽). 큰 글자는 왼쪽이다 */
const S3_SIDE: PhoneSide = 'right'

export function PhilosophyScene3({ t: time, reduced }: SceneProps) {
  const receded = reduced || time >= S3_RECEDE_AT
  const showCard = reduced || time >= S3_CARD_AT
  const showFirst = !reduced && time >= S3_FIRST_AT && time < S3_SECOND_AT
  const showSecond = reduced || time >= S3_SECOND_AT
  return (
    <div style={FILL}>
      {/* 폰(오른쪽). 흐림에서 들어와 선명하다가 흐려지며 물러난다 */}
      <Gate on={showCard} className="pointer-events-none" style={{ position: 'absolute', left: phoneLeft(S3_SIDE), top: PHONE_TOP, width: PHONE_WIDTH, height: PHONE_HEIGHT }}>
        <BlurIn show={showCard} reduced={reduced}>
          <div
            style={{
              opacity: receded ? S3_RECEDED.opacity : 1,
              transform: `scale(${receded ? S3_RECEDED.scale : 1})`,
              filter: receded && !reduced ? `blur(${S3_RECEDED.blur}px)` : undefined,
              transition: reduced ? 'none' : `opacity ${S3_RECEDE_MS}ms ${EASE_OUT}, transform ${S3_RECEDE_MS}ms ${EASE_OUT}, filter ${S3_RECEDE_MS}ms ${EASE_OUT}`,
            }}
          >
            <CapturePanel layers={[layer(TODAY_IDS, true)]} view={phoneView(TODAY_IDS)} reduced={reduced} />
          </div>
        </BlurIn>
      </Gate>

      {/* 큰 글자(폰 반대편, 왼쪽): 같은 자리에서 바뀐다 */}
      <div className="flex items-center" style={{ position: 'absolute', top: 0, bottom: 0, ...phoneTextBox(S3_SIDE) }}>
        <div className="relative whitespace-nowrap break-keep text-3xl font-extrabold" style={bigText}>
          <BlurIn show={showFirst} reduced={reduced}>
            <Gate on={showFirst}>{d.intro.philosophy.bigNew}</Gate>
          </BlurIn>
          <BlurIn show={showSecond} reduced={reduced} style={{ position: 'absolute', left: 0, top: 0 }}>
            <Gate on={showSecond}><EmphasisText text={d.intro.philosophy.bigNone} /></Gate>
          </BlurIn>
        </div>
      </div>
    </div>
  )
}

// ── ④⑤ 폰은 왼쪽, 큰 글자는 오른쪽 열(판 밖 무대 영역, 세로 가운데, 왼쪽 정렬) ──
const SIDE: PhoneSide = 'left'
const RIGHT_COLUMN: CSSProperties = textBoxStyle(SIDE)

// ── 마디 ④ (0–5초): 실제 친구 활동 피드가 흐림에서 들어오고 이름표 커서가 자기 행의 오른쪽 끝을 가리킨다 ──
const S4_CURSOR_MS = 800
const S4_HARU_AT = 1500
const S4_MIN_AT = 1900 // 이하루 뒤 0.4초
const S4_TEXT_AT = 500
const S4_CURSOR_START_Y = STAGE_HEIGHT + 10 // 폰 아래쪽 바깥(무대 px)
const S4_CURSOR_OFFSET_Y = 4 // 행 위쪽에서 화살표 끝까지(무대 px)
const S4_CURSOR_INSET_X = 80 // 행 오른쪽 끝에서 안쪽으로(무대 px). 이름 캡슐(약 76px)이 화면 안에 머문다
const FEED_IDS = ['feed-friends'] as const satisfies readonly CaptureId[]

/** 행 상자의 오른쪽 끝 안쪽, 위쪽에서 조금 내려온 한 점(무대 좌표). 캡처·행 좌표가 없으면 null이라 이름표를 그리지 않는다 */
function rowPoint(feedView: CaptureView, name: 'feedRow1' | 'feedRow3'): Point | null {
  const rect = targetRect('feed-friends', name)
  if (!rect) return null
  const at = screenPoint(SIDE, feedView, { x: rect.x + rect.w, y: rect.y })
  return { x: at.x - S4_CURSOR_INSET_X, y: at.y + S4_CURSOR_OFFSET_Y }
}

function Cursor({ tone, name, to, departAt, time, reduced }: { tone: NameCursorTone; name: string; to: Point | null; departAt: number; time: number; reduced: boolean }) {
  if (!to) return null
  const arrived = reduced || time >= departAt
  return (
    <div
      inert={!arrived}
      className="absolute left-0 top-0 pointer-events-none"
      style={{
        transform: `translate(${to.x}px, ${arrived ? to.y : S4_CURSOR_START_Y}px)`,
        transition: reduced ? 'none' : `transform ${S4_CURSOR_MS}ms ${EASE_OUT}`,
      }}
    >
      <NameCursor tone={tone} name={name} />
    </div>
  )
}

export function PhilosophyScene4({ t: time, reduced }: SceneProps) {
  const shown = reduced || time >= PANEL_IN_AT
  const showText = reduced || time >= S4_TEXT_AT
  const feedView = phoneView(FEED_IDS)
  return (
    <div style={FILL}>
      <Gate on={shown}>
        <PhoneSlot side={SIDE} show={shown} reduced={reduced} layers={[layer(FEED_IDS, true)]} view={feedView} />
      </Gate>
      <Cursor tone="blue" name={d.intro.philosophy.people.haru} to={rowPoint(feedView, 'feedRow1')} departAt={S4_HARU_AT} time={time} reduced={reduced} />
      <Cursor tone="purple" name={d.intro.philosophy.people.min} to={rowPoint(feedView, 'feedRow3')} departAt={S4_MIN_AT} time={time} reduced={reduced} />

      {/* 오른쪽 큰 글자: 판 밖 무대 영역 */}
      <BlurIn show={showText} reduced={reduced} style={RIGHT_COLUMN}>
        <Gate on={showText} className="flex h-full items-center text-2xl font-extrabold break-keep">
          <EmphasisText text={d.intro.philosophy.bigTogether} />
        </Gate>
      </BlurIn>
    </div>
  )
}

// ── 마디 ⑤ (0–5초): 실제 트라이브 선택 화면(카드 5장)에서 선택이 하나씩 옮겨 가고 오른쪽 열의 이름이 같은 박자로 바뀐다 ──
const S5_TEXT_AT = 500
/** 첫 선택(tribe-pick-1)과 이름 교체가 시작하는 시각, 그다음부터 선택·이름이 바뀌는 간격. 층 불투명도 전환(ENTER_MS)이 이 간격보다 짧다 */
export const S5_PICK_AT = 1600
export const S5_PICK_STEP_MS = 600
const TRIBE_IDS = ['tribe-pick-0', 'tribe-pick-1', 'tribe-pick-2', 'tribe-pick-3', 'tribe-pick-4', 'tribe-pick-5'] as const satisfies readonly CaptureId[]

/** 지금 보이는 선택 번호: 시작은 0(선택 없음), S5_PICK_AT부터 S5_PICK_STEP_MS마다 1씩 올라 마지막(5)에서 멈춘다. 움직임 줄이기는 항상 0이다 */
export function tribePickIndex(time: number, reduced: boolean): number {
  if (reduced || time < S5_PICK_AT) return 0
  return Math.min(TRIBE_IDS.length - 1, 1 + Math.floor((time - S5_PICK_AT) / S5_PICK_STEP_MS))
}

export function PhilosophyScene5({ t: time, reduced }: SceneProps) {
  const shown = reduced || time >= PANEL_IN_AT
  const showText = reduced || time >= S5_TEXT_AT
  const swapping = !reduced && time >= S5_PICK_AT
  const pick = tribePickIndex(time, reduced)
  // 앞선 선택 층은 그대로 두고 새 층이 그 위에서 나타난다(교차 중에 바탕이 비치지 않는다)
  const layers = TRIBE_IDS.map((id, i) => layer([id], i <= pick))
  return (
    <div style={FILL}>
      <Gate on={shown}>
        <PhoneSlot side={SIDE} show={shown} reduced={reduced} layers={layers} view={phoneView(TRIBE_IDS)} />
      </Gate>

      {/* 오른쪽 열(④와 같은 자리): 큰 글자 두 줄 + 그 아래 트라이브 이름 한 줄 */}
      <BlurIn show={showText} reduced={reduced} style={RIGHT_COLUMN}>
        <Gate on={showText} className="flex h-full flex-col justify-center">
          <div className="text-2xl font-extrabold break-keep"><EmphasisText text={d.intro.philosophy.bigTribes} /></div>
          {!reduced && (
            <Gate on={swapping} className="mt-2 text-2xl font-bold whitespace-nowrap break-keep">
              <WordSwap words={d.intro.philosophy.tribeNames} elapsedMs={time - S5_PICK_AT} intervalMs={S5_PICK_STEP_MS} reduced={reduced} />
            </Gate>
          )}
        </Gate>
      </BlurIn>
    </div>
  )
}

/** 마디 ③ 5초 + ④ 5초 + ⑤ 5초 */
export const PHILOSOPHY_SCENES: readonly SceneDefinition[] = [
  { id: 'philosophy-1', chapterId: 'philosophy', durationMs: 5000, Component: PhilosophyScene3 },
  { id: 'philosophy-2', chapterId: 'philosophy', durationMs: 5000, Component: PhilosophyScene4 },
  { id: 'philosophy-3', chapterId: 'philosophy', durationMs: 5000, Component: PhilosophyScene5 },
]
