'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { CSSProperties } from 'react'
import { d } from '@/lib/i18n'
import Button from '@/components/ui/Button'
import { EASE_OUT, PORTRAIT_HINT_MS } from './introConfig'

export type Orientation = 'unknown' | 'portrait' | 'landscape'
export type DeviceKind = 'unknown' | 'pc' | 'touch'

/** 가로 판정: matchMedia와 창 크기가 둘 다 가로일 때만 가로로 본다 */
function readOrientation(): Orientation {
  const landscapeByMedia = window.matchMedia('(orientation: landscape)').matches
  return landscapeByMedia && window.innerWidth > window.innerHeight ? 'landscape' : 'portrait'
}

function subscribeViewport(onChange: () => void) {
  const media = window.matchMedia('(orientation: landscape)')
  window.addEventListener('resize', onChange)
  window.addEventListener('orientationchange', onChange)
  window.visualViewport?.addEventListener('resize', onChange)
  media.addEventListener('change', onChange)
  return () => {
    window.removeEventListener('resize', onChange)
    window.removeEventListener('orientationchange', onChange)
    window.visualViewport?.removeEventListener('resize', onChange)
    media.removeEventListener('change', onChange)
  }
}

/** 화면 방향. 첫 렌더(서버·하이드레이션)는 `unknown`이라 안내가 번쩍이지 않는다 */
export function useOrientation(): Orientation {
  return useSyncExternalStore(subscribeViewport, readOrientation, () => 'unknown')
}

/** 마우스와 호버가 있는 기기(PC)는 가로 유도 없이 바로 무대를 연다 */
export function useDeviceKind(): DeviceKind {
  return useSyncExternalStore(
    subscribeViewport,
    () => (window.matchMedia('(hover: hover) and (pointer: fine)').matches ? 'pc' : 'touch'),
    () => 'unknown',
  )
}

type LockableOrientation = ScreenOrientation & { lock?: (orientation: string) => Promise<void> }

/** 전체 화면과 가로 고정을 요청한다. 지원하지 않거나 거절되면 조용히 넘어간다. 사용자 탭 안에서 불러야 한다 */
export async function requestLandscapeFullscreen(): Promise<void> {
  try {
    await document.documentElement.requestFullscreen?.()
  } catch {
    // 지원하지 않거나 거절되면 그대로 재생한다
  }
  try {
    await (screen.orientation as LockableOrientation | undefined)?.lock?.('landscape')
  } catch {
    // 아이폰 사파리 등은 가로 고정을 지원하지 않는다
  }
}

const FULL_SCREEN: CSSProperties = {
  position: 'fixed',
  top: 0,
  left: 0,
  width: '100%',
  height: '100dvh',
  background: 'var(--intro-stage-background)',
  touchAction: 'none',
  overscrollBehavior: 'none',
}

/** 방향을 읽기 전: 검정 화면만 보인다 */
export function BlackScreen() {
  return <div aria-hidden="true" style={FULL_SCREEN} />
}

/** 가로 유도 ① 세로 진입 / ③ 재생 중 세로 전환: 휴대폰 윤곽이 90도 돌아가는 안내 */
export function PortraitGuide({ onStayPortrait, reduced }: { onStayPortrait: () => void; reduced: boolean }) {
  const phoneRef = useRef<SVGSVGElement>(null)
  const [hintShown, setHintShown] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => setHintShown(true), PORTRAIT_HINT_MS)
    return () => window.clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (reduced) return
    const anim = phoneRef.current?.animate(
      [
        { transform: 'rotate(0deg)', offset: 0 },
        { transform: 'rotate(90deg)', offset: 0.4 },
        { transform: 'rotate(90deg)', offset: 0.8 },
        { transform: 'rotate(0deg)', offset: 1 },
      ],
      { duration: 2400, iterations: Infinity, easing: EASE_OUT },
    )
    return () => anim?.cancel()
  }, [reduced])

  return (
    <div
      data-page-base=""
      style={{
        ...FULL_SCREEN,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 16,
        paddingBottom: 'calc(env(safe-area-inset-bottom) + 72px)',
      }}
    >
      <svg
        ref={phoneRef}
        aria-hidden="true"
        viewBox="0 0 48 48"
        width={64}
        height={64}
        fill="none"
        stroke="var(--foreground-on-page)"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="14" y="5" width="20" height="38" rx="4" />
      </svg>
      <p className="m-0 break-keep text-center text-xl font-extrabold" style={{ color: 'var(--foreground-on-page)' }}>
        {d.intro.orientation.rotate}
      </p>
      <p
        className="m-0 max-w-xs break-keep text-center text-sm text-balance"
        style={{ color: 'var(--muted-on-page)', opacity: hintShown ? 1 : 0, transition: reduced ? 'none' : `opacity 400ms ${EASE_OUT}` }}
      >
        {d.intro.orientation.lockHint}
      </p>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 'calc(env(safe-area-inset-bottom) + 8px)', display: 'flex', justifyContent: 'center' }}>
        <Button variant="ghost" surface="dark" onClick={onStayPortrait}>
          {d.intro.orientation.stayPortrait}
        </Button>
      </div>
    </div>
  )
}

/** 가로 유도 ② 가로 감지: 화면 전체가 탭 영역이다. 전체 화면·가로 고정 요청은 사용자 탭이 있어야 해서 이 단계를 둔다 */
export function StartPrompt({ onStart }: { onStart: () => void }) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onStart}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') onStart()
      }}
      style={{ ...FULL_SCREEN, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
    >
      <p className="m-0 break-keep text-xl font-extrabold" style={{ color: 'var(--foreground-on-page)' }}>
        {d.intro.orientation.tapToStart}
      </p>
    </div>
  )
}
