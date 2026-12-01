'use client'

import { useEffect, useState } from 'react'
import { d, t } from '@/lib/i18n'
import { useReducedMotion } from '@/lib/motion'
import IntroStage from './IntroStage'
import {
  BlackScreen,
  PortraitGuide,
  StartPrompt,
  requestLandscapeFullscreen,
  useDeviceKind,
  useOrientation,
} from './OrientationGate'
import { EASE_IN, EXIT_MS } from './introConfig'
import ControlsOverlay, { type ChapterNavItem } from './player/ControlsOverlay'
import { useScenePlayer } from './player/useScenePlayer'
import { ENDING_SCENES } from './scenes/endingScenes'
import { MENU_SCENES } from './scenes/menuScenes'
import { OPEN_SCENES, type SceneDefinition } from './scenes/openScenes'
import { PHILOSOPHY_SCENES } from './scenes/philosophyScenes'
import { SCENARIO_A_SCENES } from './scenes/scenarioAScenes'
import { SCENARIO_B_SCENES } from './scenes/scenarioBScenes'
import { SCENARIO_C_SCENES } from './scenes/scenarioCScenes'
import { SCENARIO_D_SCENES } from './scenes/scenarioDScenes'

const SCENES: readonly SceneDefinition[] = [...OPEN_SCENES, ...PHILOSOPHY_SCENES, ...MENU_SCENES, ...SCENARIO_D_SCENES, ...SCENARIO_B_SCENES, ...SCENARIO_C_SCENES, ...SCENARIO_A_SCENES, ...ENDING_SCENES]
const CHAPTER_ORDER = ['open', 'philosophy', 'menu', 'scenario'] as const

/**
 * /intro 최상위 클라이언트 컴포넌트(티켓 20261130_1518): 가로 유도 게이트 → 무대 → 현재 마디, 그리고 조작 장치·위치 표시.
 * Supabase·Strava·지도 API를 부르지 않는다.
 *
 * 무대를 보이는 조건: PC는 늘 / 휴대폰은 «세로로 볼게요»를 골랐거나, 가로에서 «탭해서 시작»을 누른 뒤 가로인 동안.
 * 재생 중 세로로 돌리면 무대가 빠지고 시간이 멈춘다(마디 번호·경과 시간은 이 컴포넌트가 들고 있어 가로로 돌아오면 이어진다).
 */
export default function IntroPlayer() {
  const orientation = useOrientation()
  const device = useDeviceKind()
  const reduced = useReducedMotion()
  const [started, setStarted] = useState(false)
  const [stayPortrait, setStayPortrait] = useState(false)

  const ready = orientation !== 'unknown' && device !== 'unknown'
  const stageVisible = ready && (device === 'pc' || stayPortrait || (started && orientation === 'landscape'))
  const showStart = ready && !stageVisible && orientation === 'landscape' && !started
  const showPortraitGuide = ready && !stageVisible && orientation === 'portrait'

  const player = useScenePlayer({ scenes: SCENES, active: stageVisible, reduced })

  // 무대 위에서 당겨서 새로고침·주소창 접힘이 일어나지 않게 문서 스크롤을 막는다
  useEffect(() => {
    const { documentElement: html, body } = document
    const prev = [html.style.overscrollBehavior, body.style.overscrollBehavior, body.style.overflow]
    html.style.overscrollBehavior = 'none'
    body.style.overscrollBehavior = 'none'
    body.style.overflow = 'hidden'
    return () => {
      html.style.overscrollBehavior = prev[0]
      body.style.overscrollBehavior = prev[1]
      body.style.overflow = prev[2]
    }
  }, [])

  const handleStart = () => {
    setStarted(true)
    void requestLandscapeFullscreen()
  }

  const scene = player.scene
  // 위치 표시는 같은 챕터 안에서도 시나리오 이름(positionName)이 같은 마디끼리 센다(«9조각 · 2/4»)
  const chapterScenes = SCENES.filter((s) => s.chapterId === scene.chapterId && s.positionName === scene.positionName)
  const chapterLabel = scene.positionName ?? d.intro.chapters[scene.chapterId]
  const positionLabel = t(d.intro.controls.position, {
    chapter: chapterLabel,
    n: chapterScenes.indexOf(scene) + 1,
    total: chapterScenes.length,
  })
  const stageLabel = t(d.intro.controls.stageLabel, {
    chapter: chapterLabel,
    n: chapterScenes.indexOf(scene) + 1,
    total: chapterScenes.length,
  })
  const chapters: ChapterNavItem[] = CHAPTER_ORDER.map((id) => ({
    id,
    label: d.intro.chapters[id],
    current: id === scene.chapterId,
    enabled: SCENES.some((s) => s.chapterId === id),
  }))

  const Scene = scene.Component

  return (
    <div data-page-base="" style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100dvh', background: 'var(--intro-stage-background)' }}>
      {!ready && <BlackScreen />}
      {showStart && <StartPrompt onStart={handleStart} />}
      {showPortraitGuide && <PortraitGuide onStayPortrait={() => setStayPortrait(true)} reduced={reduced} />}
      {stageVisible && (
        <IntroStage
          ariaLabel={stageLabel}
          attachStage={player.attachStage}
          stageProps={player.stageProps}
          overlay={
            <ControlsOverlay
              visible={player.controlsVisible}
              playing={player.playing}
              onTogglePlay={player.togglePlay}
              chapters={chapters}
              onChapter={(id) => {
                const first = SCENES.findIndex((s) => s.chapterId === id)
                if (first >= 0) player.goTo(first)
              }}
              positionLabel={positionLabel}
              positionVisible={player.positionVisible}
              reduced={reduced}
            />
          }
        >
          {/* 마디 전환: 지금 마디가 먼저 흐려지며 빠지고(퇴장은 등장보다 빠르다) 새 마디가 처음부터 재생된다 */}
          <div
            key={scene.id}
            style={{
              position: 'absolute',
              inset: 0,
              opacity: player.leaving ? 0 : 1,
              transition: reduced ? 'none' : `opacity ${EXIT_MS}ms ${EASE_IN}`,
            }}
          >
            <Scene t={player.elapsedMs} reduced={reduced} actions={{ restart: () => player.goTo(0) }} />
          </div>
        </IntroStage>
      )}
    </div>
  )
}
