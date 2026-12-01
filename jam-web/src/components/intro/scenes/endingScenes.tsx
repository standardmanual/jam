'use client'

import { d } from '@/lib/i18n'
import Button from '@/components/ui/Button'
import { TabBarStatic } from '@/components/ui/TabBar'
import {
  EASE_OUT,
  ENDING_BUTTONS_AT,
  ENDING_BUTTONS_TOP,
  ENDING_BUTTON_GAP,
  ENDING_BUTTON_RISE_PX,
  ENDING_BUTTON_STAGGER_MS,
  ENDING_BUTTON_WIDTH,
  ENDING_SWAP_AT,
  ENDING_SWAP_FADE_MS,
  ENDING_TABBAR_AT,
  ENDING_TABBAR_BOTTOM,
  ENDING_TABBAR_WIDTH,
  ENDING_TAB_STEP_AT,
  ENDING_TAB_STEP_MS,
  ENDING_TEXT_CENTER_Y,
  ENDING_TODAY_OFFSET,
  ENDING_TYPE_AT,
  ENDING_ZOOM_AT,
  ENDING_ZOOM_MS,
  ENDING_ZOOM_SCALE,
  ENTER_MS,
} from '../introConfig'
import { BlurIn } from '../motion/BlurIn'
import { EmphasisText } from '../motion/emphasis'
import { TypeText } from '../motion/TypeText'
import type { SceneDefinition, SceneProps } from './openScenes'
import { BIG_CLASS, FILL, bigText } from './sceneKit'

/**
 * 마무리 마디 ㉙(티켓 20261201_1257). 8초: 0–3초 큰 글자 타자·교체, 3–6초 탭바 칸이 왼쪽부터 켜지고 두 단추가 나타남, 6–8초 투데이 칸이 커지며 오픈 ①로 돌아간다.
 * 두 단추는 무대에서 실제로 눌린다(«다시 보기» 오픈 ①부터 다시 재생, «JAM 시작하기» 서비스 첫 화면 이동).
 * 움직임 줄이기에서는 마지막 상태(둘째 줄 문구·탭바·두 단추)에서 멈춘다.
 */
const e = d.intro.ending

/** 탭바 칸 순서(투데이→배지→체크인→미션→보관함). 실제 탭바(`baseTabs`)와 같은 경로·순서다 */
export const ENDING_TAB_HREFS = ['/', '/badges', '/drops', '/missions', '/inventory'] as const

/** 시각에 켜진 칸의 경로. 탭바가 나타나기 전·움직임 줄이기·확대 구간에서는 투데이다 */
export function endingActiveHref(time: number, reduced: boolean): string {
  if (reduced || time >= ENDING_ZOOM_AT || time < ENDING_TAB_STEP_AT) return ENDING_TAB_HREFS[0]
  const step = Math.floor((time - ENDING_TAB_STEP_AT) / ENDING_TAB_STEP_MS)
  return ENDING_TAB_HREFS[Math.min(step, ENDING_TAB_HREFS.length - 1)]
}

export function EndingScene({ t: time, reduced, actions }: SceneProps) {
  const swapped = reduced || time >= ENDING_SWAP_AT
  const leaving = !reduced && time >= ENDING_ZOOM_AT
  const fade = reduced ? 'none' : `opacity ${ENDING_SWAP_FADE_MS}ms ${EASE_OUT}`
  return (
    <div style={{ ...FILL, overflow: 'hidden' }}>
      {/* 큰 글자: 같은 자리에서 불투명도로 바뀐다. 두 줄을 한 칸에 겹쳐 놓아 자리가 튀지 않는다 */}
      <div
        className={`${BIG_CLASS} items-center text-center`}
        style={{
          ...bigText,
          position: 'absolute',
          left: 0,
          right: 0,
          top: ENDING_TEXT_CENTER_Y,
          transform: 'translateY(-50%)',
          opacity: leaving ? 0 : 1,
          transition: fade,
        }}
      >
        <span className="inline-grid">
          <span style={{ gridArea: '1 / 1', opacity: swapped ? 0 : 1, transition: fade }}>
            <TypeText text={e.lines[0]} elapsedMs={time - ENDING_TYPE_AT} reduced={reduced} />
          </span>
          <span aria-hidden={swapped ? undefined : 'true'} style={{ gridArea: '1 / 1', opacity: swapped ? 1 : 0, transition: fade }}>
            <EmphasisText text={e.lines[1]} />
          </span>
        </span>
      </div>

      {/* 탭바: 칸이 왼쪽부터 켜지고, 6초부터 투데이 칸을 중심으로 커진다 */}
      <BlurIn
        show={reduced || time >= ENDING_TABBAR_AT}
        reduced={reduced}
        style={{ position: 'absolute', left: 0, right: 0, bottom: ENDING_TABBAR_BOTTOM, display: 'flex', justifyContent: 'center' }}
      >
        <div
          style={{
            width: ENDING_TABBAR_WIDTH,
            display: 'flex',
            justifyContent: 'center',
            transformOrigin: `${ENDING_TABBAR_WIDTH / 2 - ENDING_TODAY_OFFSET}px 50%`,
            transform: leaving ? `scale(${ENDING_ZOOM_SCALE})` : 'none',
            transition: reduced ? 'none' : `transform ${ENDING_ZOOM_MS}ms ${EASE_OUT}`,
          }}
        >
          <TabBarStatic activeHref={endingActiveHref(time, reduced)} />
        </div>
      </BlurIn>

      {/* 두 단추: 위(주)부터 차례로 아래에서 올라온다. 세로로 쌓고 폭을 같게 둔다 */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: ENDING_BUTTONS_TOP,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: ENDING_BUTTON_GAP,
          opacity: leaving ? 0 : 1,
          pointerEvents: leaving ? 'none' : 'auto',
          transition: fade,
        }}
      >
        {[
          <Button key="start" href="/" style={{ width: ENDING_BUTTON_WIDTH }}>
            {e.start}
          </Button>,
          <Button key="replay" variant="dim" onClick={actions?.restart} style={{ width: ENDING_BUTTON_WIDTH }}>
            {e.replay}
          </Button>,
        ].map((button, i) => {
          const shown = reduced || time >= ENDING_BUTTONS_AT + i * ENDING_BUTTON_STAGGER_MS
          return (
            <div
              key={button.key}
              // 아직 나오기 전이거나 사라지는 중에는 키보드 포커스·스크린리더도 막는다(opacity만으로는 Tab이 보이지 않는 단추에 닿는다)
              inert={!shown || leaving}
              aria-hidden={!shown || leaving}
              style={{
                opacity: shown ? 1 : 0,
                transform: `translateY(${shown ? 0 : ENDING_BUTTON_RISE_PX}px)`,
                transition: reduced ? 'none' : `opacity ${ENTER_MS}ms ${EASE_OUT}, transform ${ENTER_MS}ms ${EASE_OUT}`,
                pointerEvents: shown ? 'auto' : 'none',
              }}
            >
              {button}
            </div>
          )
        })}
      </div>
    </div>
  )
}

/** 마디 ㉙ 8초. 위치 표시는 «마무리 · 1/1»(시나리오 챕터에 속하되 positionName이 달라 따로 센다) */
export const ENDING_SCENES: readonly SceneDefinition[] = [
  { id: 'ending-1', chapterId: 'scenario', positionName: e.positionName, durationMs: 8000, Component: EndingScene },
]
