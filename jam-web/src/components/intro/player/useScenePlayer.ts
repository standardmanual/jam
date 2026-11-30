'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { CLOCK_TICK_MS, CONTROLS_VISIBLE_MS, EXIT_MS, POSITION_VISIBLE_MS } from '../introConfig'
import {
  classifyPointer,
  isLocked,
  judgeKey,
  judgeWheel,
  nextLockUntil,
  resolveTarget,
  type NavIntent,
} from './sceneNavigation'

export interface SceneMeta {
  id: string
  chapterId: string
  durationMs: number
}

interface Options<T extends SceneMeta> {
  scenes: readonly T[]
  /** 꺼져 있으면 시간이 멈추고 입력도 받지 않는다(가로 유도 화면이 떠 있을 때) */
  active: boolean
  /** 움직임 줄이기: 시간이 흐르지 않고 각 장면은 마지막 상태로 멈춘다. 마디 이동은 된다 */
  reduced: boolean
}

/**
 * 마디 목록·현재 마디·마디 안 경과 시간·재생/일시정지·이동을 한 곳에서 관리한다(티켓 20261130_1518).
 * 경과 시간은 이 훅만 센다. 장면은 `elapsedMs`를 받아 그 시각의 모습만 그린다.
 */
export function useScenePlayer<T extends SceneMeta>({ scenes, active, reduced }: Options<T>) {
  const [index, setIndex] = useState(0)
  const [elapsedMs, setElapsedMs] = useState(0)
  const [userPaused, setUserPaused] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [controlsVisible, setControlsVisible] = useState(false)
  const [positionVisible, setPositionVisible] = useState(false)
  const [stageEl, setStageEl] = useState<HTMLElement | null>(null)

  const elapsedRef = useRef(0)
  const lockUntilRef = useRef(0)
  const exitTimerRef = useRef<number | null>(null)
  const controlsTimerRef = useRef<number | null>(null)
  const positionTimerRef = useRef<number | null>(null)
  const pointerRef = useRef<{ x: number; y: number; t: number } | null>(null)

  const count = scenes.length
  const current = scenes[index]
  const running = active && !userPaused && !leaving && !reduced

  const showPosition = useCallback(() => {
    setPositionVisible(true)
    if (positionTimerRef.current !== null) window.clearTimeout(positionTimerRef.current)
    positionTimerRef.current = window.setTimeout(() => setPositionVisible(false), POSITION_VISIBLE_MS)
  }, [])

  const showControls = useCallback(() => {
    setControlsVisible(true)
    if (controlsTimerRef.current !== null) window.clearTimeout(controlsTimerRef.current)
    controlsTimerRef.current = window.setTimeout(() => setControlsVisible(false), CONTROLS_VISIBLE_MS)
  }, [])

  /** target 마디로 간다. 지금 마디가 먼저 빠지고(EXIT_MS), 새 마디가 처음부터 재생된다. 일시정지 중이어도 재생이 다시 시작된다 */
  const goTo = useCallback(
    (target: number, auto = false) => {
      const now = performance.now()
      if (!auto && isLocked(now, lockUntilRef.current)) return
      lockUntilRef.current = nextLockUntil(now)
      setLeaving(true)
      if (exitTimerRef.current !== null) window.clearTimeout(exitTimerRef.current)
      exitTimerRef.current = window.setTimeout(
        () => {
          elapsedRef.current = 0
          setElapsedMs(0)
          setIndex(target)
          setUserPaused(false)
          setLeaving(false)
          showPosition()
        },
        reduced ? 0 : EXIT_MS,
      )
    },
    [reduced, showPosition],
  )

  const intend = useCallback(
    (intent: NavIntent) => {
      const target = resolveTarget(index, count, intent)
      if (target !== null) goTo(target)
    },
    [index, count, goTo],
  )

  const togglePlay = useCallback(() => {
    setUserPaused((p) => !p)
    showControls()
  }, [showControls])

  // 시계: 재생 중일 때만 돈다. 마디 길이에 닿으면 다음 마디로 자동으로 넘어간다(마지막 다음은 처음)
  useEffect(() => {
    if (!running || !current) return
    let raf = 0
    let last = performance.now()
    const loop = (now: number) => {
      elapsedRef.current += Math.min(now - last, 100)
      last = now
      const shown = Math.min(current.durationMs, Math.floor(elapsedRef.current / CLOCK_TICK_MS) * CLOCK_TICK_MS)
      setElapsedMs((prev) => (prev === shown ? prev : shown))
      if (elapsedRef.current >= current.durationMs) {
        const target = resolveTarget(index, count, 'next')
        if (target !== null) goTo(target, true)
        return
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [running, current, index, count, goTo])

  // 휠(트랙패드 관성 포함): 잠금 중에 들어온 값은 잠금을 연장해 관성이 끝날 때까지 막는다
  useEffect(() => {
    if (!stageEl || !active) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const now = performance.now()
      if (isLocked(now, lockUntilRef.current)) {
        lockUntilRef.current = nextLockUntil(now)
        return
      }
      intend(judgeWheel(e.deltaY))
    }
    stageEl.addEventListener('wheel', onWheel, { passive: false })
    return () => stageEl.removeEventListener('wheel', onWheel)
  }, [stageEl, active, intend])

  useEffect(() => {
    if (!active) return
    const onKey = (e: KeyboardEvent) => {
      const k = judgeKey(e.key)
      if (k === null) return
      e.preventDefault()
      if (k === 'toggle') togglePlay()
      else intend(k)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active, intend, togglePlay])

  useEffect(
    () => () => {
      for (const ref of [exitTimerRef, controlsTimerRef, positionTimerRef]) {
        if (ref.current !== null) window.clearTimeout(ref.current)
      }
    },
    [],
  )

  const stageProps = useMemo(
    () => ({
      onPointerDown: (e: ReactPointerEvent) => {
        pointerRef.current = { x: e.clientX, y: e.clientY, t: performance.now() }
      },
      onPointerUp: (e: ReactPointerEvent) => {
        const start = pointerRef.current
        pointerRef.current = null
        if (!start || !active) return
        const result = classifyPointer({
          dx: e.clientX - start.x,
          dy: e.clientY - start.y,
          dtMs: performance.now() - start.t,
        })
        if (result === 'tap') showControls()
        else intend(result)
      },
      onPointerCancel: () => {
        pointerRef.current = null
      },
    }),
    [active, intend, showControls],
  )

  return {
    index,
    scene: current,
    /** 마디 안 경과 시간(ms). 움직임 줄이기에서는 마디 끝 값이라 장면이 마지막 상태로 보인다 */
    elapsedMs: reduced && current ? current.durationMs : elapsedMs,
    playing: !userPaused,
    leaving,
    controlsVisible,
    positionVisible,
    togglePlay,
    goTo: (target: number) => goTo(target),
    attachStage: setStageEl,
    stageProps,
  }
}
