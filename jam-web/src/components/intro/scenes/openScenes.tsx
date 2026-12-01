'use client'

import type { ComponentType, CSSProperties } from 'react'
import { d } from '@/lib/i18n'
import { targetRatio, type CaptureId, type Ratio } from '@/lib/introCapture/captureMeta'
import { TabBarStatic } from '@/components/ui/TabBar'
import { Camera } from '../IntroStage'
import { EASE_OUT, ENTER_MS, MENU_CAPTURE_ANCHOR, MENU_CAPTURE_ZOOM, MENU_TEXT_BOX, OPEN_TODAY_ANCHOR, OPEN_TODAY_ZOOM, PANEL_HEIGHT } from '../introConfig'
import { OPEN_SLOT_IMAGES } from '../demoData'
import { BlurIn } from '../motion/BlurIn'
import { ImageSlot } from '../motion/ImageSlot'
import { TypeText } from '../motion/TypeText'
import { WordSwap } from '../motion/WordSwap'
import { BadgeThumb, SyncPill } from './menuPanels'
import { DOT_FROM_OFFSET, DOT_MOVE, Dot, FILL, layer, midPanel, view } from './sceneKit'

/** 시나리오 B가 가져다 쓰는 이름을 그대로 둔다(정의는 menuPanels) */
export { BadgeThumb }

/**
 * 오픈 마디 ①②(티켓 20261130_1518). 시간축은 상위 티켓 20261130_1514 스토리보드 «오픈 (14초)» 표다.
 * 장면은 마디 안 경과 시간(`t`, ms)만 받아 그 시각의 모습을 그린다. 시간을 세는 곳은 useScenePlayer 한 곳이다.
 */
export interface SceneProps {
  /** 마디가 시작된 뒤 지난 시간(ms) */
  t: number
  reduced: boolean
  /** 마디 안 단추가 부르는 플레이어 동작(마무리 ㉙ «다시 보기»). 없으면 단추가 아무 일도 하지 않는다 */
  actions?: { restart: () => void }
}

// ── 마디 ① (스토리보드 0–7초) ──────────────────────────────────────────────
const TABBAR_FOCUS_AT = 300 // 투데이 아이콘만 남기 시작
const TABBAR_OUT_AT = 1500 // 탭바가 빠지고 글자가 시작
const PHRASE_WORDS_AT = 2000 // «하던 대로» 타자가 끝나고 뒤 단어가 나온다
const AFTER_PHRASE_AT = 5000 // 글자가 왼쪽으로 밀리고 오른쪽 문장이 나온다
const SHIFT_PX = 100 // 오른쪽 문장이 들어올 만큼 밀리는 거리(무대 px)
const TABBAR_WIDTH = 388 // 탭바 최대 폭(--floating-bar-max-width)과 같다
const TABBAR_ZOOM = 1.5
const TABBAR_ACTIVE_OFFSET = 151 // 탭바 가운데에서 투데이 칸 가운데까지 거리(무대 px). 확대할 때 이만큼 옮겨 투데이가 가운데에 오게 한다

const bigText: CSSProperties = { color: 'var(--foreground-on-page)', lineHeight: 1.3 }

export function OpenScene1({ t: time, reduced }: SceneProps) {
  const shifted = time >= AFTER_PHRASE_AT
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      {/* 확대: 탭바에서 투데이만 남고 커진다 */}
      <BlurIn
        show={time < TABBAR_OUT_AT}
        reduced={reduced}
        style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
      >
        <div
          style={{
            width: TABBAR_WIDTH,
            display: 'flex',
            justifyContent: 'center',
            transform: time >= TABBAR_FOCUS_AT ? `translateX(${TABBAR_ACTIVE_OFFSET * TABBAR_ZOOM}px) scale(${TABBAR_ZOOM})` : 'none',
            transition: reduced ? 'none' : `transform 1000ms ${EASE_OUT}`,
          }}
        >
          <TabBarStatic activeHref="/" onlyActive={time >= TABBAR_FOCUS_AT} />
        </div>
      </BlurIn>

      {/* 타자·교체·슬롯: «하던 대로 [달리고]» → «끝나면 [동기화 알약]» */}
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div
          className="relative whitespace-nowrap break-keep text-3xl font-extrabold"
          style={{
            ...bigText,
            transform: `translateX(${shifted ? -SHIFT_PX : 0}px)`,
            transition: reduced ? 'none' : `transform 700ms ${EASE_OUT}`,
          }}
        >
          <TypeText text={`${d.intro.open.fixedPhrase} `} elapsedMs={time - TABBAR_OUT_AT} reduced={reduced} />
          <WordSwap words={d.intro.open.words} elapsedMs={time - PHRASE_WORDS_AT} reduced={reduced} />
          <BlurIn
            show={shifted}
            reduced={reduced}
            className="flex items-center"
            style={{ position: 'absolute', left: '100%', top: 0, bottom: 0, marginLeft: 24, gap: 12 }}
          >
            <span>{d.intro.open.afterPhrase}</span>
            <ImageSlot frames={[<SyncPill key="sync" />]} elapsedMs={time - AFTER_PHRASE_AT} size={40} width={92} reduced={reduced} />
          </BlurIn>
        </div>
      </div>
    </div>
  )
}

// ── 마디 ② (스토리보드 7–14초) ─────────────────────────────────────────────
// 판은 실제 화면 캡처다(티켓 20261201_1443). 투데이(실제 홈 피드 카드) → 동기화 알약을 누르면 획득 연출 배지 카드 3장 → JAM 카드가 한 판 위에서 불투명도로 바뀐다.
// 캡처가 없으면 글자 없는 빈 판 틀과 판 가운데 좌표로 물러선다. 움직임 줄이기는 JAM 카드로 정지하고 점은 그리지 않는다.
const PANEL_RISE_AT = 100
const DOT_AT = 1500 // 손가락 점이 나타나 동기화 알약으로 이동(DOT_MOVE 뒤에 눌린다)
const CAROUSEL_AT = 3000 // 누른 결과: 획득 연출로 바뀌고 오른쪽 열이 나온다. 점은 판이 움직이기 전에 빠진다
const CARD_FIRST_AT = 3200
const CARD_STEP_MS = 800
const TODAY_IDS = ['today-open'] as const satisfies readonly CaptureId[]
const CARD_IDS = [['reveal-open-1'], ['reveal-open-2'], ['reveal-open-3']] as const satisfies readonly (readonly CaptureId[])[]
const JAM_IDS = ['reveal-open-jam'] as const satisfies readonly CaptureId[]
const REVEAL_IDS = ['reveal-open-1', 'reveal-open-2', 'reveal-open-3', 'reveal-open-jam'] as const satisfies readonly CaptureId[]
const CENTER: Ratio = { x: 0.5, y: 0.5 }
/** 오른쪽 열: 시나리오 C와 같은 자리(MENU_TEXT_BOX), 세로 가운데, 왼쪽 정렬 */
const RIGHT_BOX: CSSProperties = { ...bigText, position: 'absolute', top: 0, bottom: 0, ...MENU_TEXT_BOX }

export function OpenScene2({ t: time, reduced }: SceneProps) {
  const risen = reduced || time >= PANEL_RISE_AT
  const result = reduced || time >= CAROUSEL_AT
  // 배지 카드 3장(0~2) 다음 네 번째(3, 마지막)가 JAM 카드다
  const cardIndex = reduced ? CARD_IDS.length : Math.max(0, Math.min(CARD_IDS.length, Math.floor((time - CARD_FIRST_AT) / CARD_STEP_MS)))

  const pill = targetRatio('today-open', 'syncButton')
  // 투데이는 알약이 위쪽에 놓이게, 획득 연출은 카드가 가운데에 놓이게 판 안 위치를 바꾼다
  const todayView = view(TODAY_IDS, { x: CENTER.x, y: pill.y }, OPEN_TODAY_ZOOM, OPEN_TODAY_ANCHOR)
  const revealView = view(REVEAL_IDS, CENTER, MENU_CAPTURE_ZOOM, MENU_CAPTURE_ANCHOR)
  const pillAt = todayView.at(pill)
  const layers = [layer(TODAY_IDS, !result), ...CARD_IDS.map((ids, i) => layer(ids, result && cardIndex === i)), layer(JAM_IDS, result && cardIndex === CARD_IDS.length)]

  return (
    <div style={FILL}>
      {/* 판 밖 오른쪽 열: «오늘 획득한 [배지 그림 슬롯]», 왼쪽 정렬. 보이지 않는 동안은 탭 순서에도 읽기에도 잡히지 않는다 */}
      <BlurIn show={result} reduced={reduced} className="text-2xl font-extrabold whitespace-nowrap break-keep" style={RIGHT_BOX}>
        <div inert={!result} aria-hidden={result ? undefined : true} className="flex h-full items-center" style={{ gap: 10 }}>
          <span>{d.intro.open.receivedPhrase}</span>
          <ImageSlot
            frames={OPEN_SLOT_IMAGES.map((src) => (
              <BadgeThumb key={src} src={src} size={40} />
            ))}
            elapsedMs={time - CAROUSEL_AT}
            size={44}
            reduced={reduced}
          />
        </div>
      </BlurIn>

      {/* 상승: 판이 아래에서 올라온다(중경). 판이 한 장이라 판 틀(width 100%)은 흐름 안에 둔다 */}
      <Camera distance="mid" reduced={reduced}>
        <div
          inert={!risen}
          style={{
            transform: `translateY(${risen ? 0 : PANEL_HEIGHT / 2}px)`,
            opacity: risen ? 1 : 0,
            transition: reduced ? 'none' : `transform 900ms ${EASE_OUT}, opacity 400ms ${EASE_OUT}`,
          }}
        >
          {midPanel(layers, result ? revealView : todayView, reduced, ENTER_MS)}
        </div>
        {/* 누름: 손가락 점이 실제 동기화 알약 위로 올라와 누른다(좌표는 캡처의 요소 상자에서 나온다) */}
        <Dot
          time={time}
          start={DOT_AT}
          end={CAROUSEL_AT}
          from={{ x: pillAt.x + DOT_FROM_OFFSET.x, y: pillAt.y + DOT_FROM_OFFSET.y }}
          to={pillAt}
          moveMs={DOT_MOVE}
          reduced={reduced}
        />
      </Camera>
    </div>
  )
}

export interface SceneDefinition {
  id: string
  chapterId: 'open' | 'philosophy' | 'menu' | 'scenario'
  /** 위치 표시에 챕터 이름 대신 쓰는 이름(시나리오 마디: «푸드트럭») */
  positionName?: string
  durationMs: number
  Component: ComponentType<SceneProps>
}

/** 마디 ① 7초 + 마디 ② 7초 */
export const OPEN_SCENES: readonly SceneDefinition[] = [
  { id: 'open-1', chapterId: 'open', durationMs: 7000, Component: OpenScene1 },
  { id: 'open-2', chapterId: 'open', durationMs: 7000, Component: OpenScene2 },
]
