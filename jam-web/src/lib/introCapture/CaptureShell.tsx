'use client'

import { useState, type ReactNode } from 'react'
import { ToastProvider } from '@/components/ui/Toast'
import { TabBarStatic } from '@/components/ui/TabBar'
import Footer from '@/components/ui/Footer'
import { TopNavDataProvider, type TopNavData } from '@/lib/topNavData'
import { MAIN_PAGE_BACKGROUND, PAGE_GRADIENT_BACKGROUND } from '@/lib/pageBackground'
import { getActiveFixtures, resolveApiFixture, setActiveFixtures, SYNC_PATH, type ApiFixtures } from './apiFixtures'

/**
 * /intro 캡처 경로의 문맥 감싸기와 «동작 막기» (티켓 20261130_2329 C-1)
 *
 * (main) 레이아웃이 주던 문맥(토스트·상단 메뉴 값·바탕 래퍼·하단 탭)을 데모 값으로 다시 감싼다. 화면 컴포넌트는 고치지 않는다.
 *
 * 동작 막기: 화면 안의 노출·클릭 기록, 미션 «참가» 요청, 분석 전송이 나가지 않게 이 파일이 불러와지는 순간 막는다.
 * 자식의 이펙트가 부모보다 먼저 돌기 때문에 컴포넌트 안이 아니라 모듈 맨 위에서 바꾼다.
 * - `/api/` 요청 fetch는 거절한다(다른 요청은 Next 자체 동작이라 그대로 둔다). 단 GET이고 고정 응답(`apiFixtures.ts`)이 있는 경로는
 *   네트워크로 나가지 않고 브라우저 안에서 그 JSON을 돌려준다(체크인 지도 마커·장소 카드, 티켓 20261201_0030 C-2). 쓰기 요청은 언제나 거절이다.
 * - gtag·sendBeacon은 빈 함수다.
 * 이중 방어로 capture.mjs가 Playwright에서 `/api/**` 요청을 모두 끊고, 한 건이라도 나가면 실패로 알린다.
 */
export function blockCaptureSideEffects(target: {
  fetch?: typeof fetch
  gtag?: unknown
  navigator?: { sendBeacon?: unknown }
}) {
  const originalFetch = target.fetch
  if (originalFetch) {
    target.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
      const path = url.startsWith('http') ? new URL(url).pathname : url
      if (path.startsWith('/api/')) {
        const method = (init?.method ?? (typeof input === 'object' && 'method' in input ? input.method : 'GET')).toUpperCase()
        // 동기화 «진행 중» 화면만: 요청을 보내지 않고 응답을 영영 주지 않는다(쓰기 요청이 나가지 않는다)
        if (method === 'POST' && path.split('?')[0] === SYNC_PATH && getActiveFixtures()?.syncHang) return new Promise<Response>(() => {})
        const body = method === 'GET' ? resolveApiFixture(path.split('?')[0], getActiveFixtures()) : undefined
        if (body !== undefined) return Promise.resolve(new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } }))
        return Promise.reject(new Error('캡처 경로에서는 API 요청을 보내지 않아요'))
      }
      return originalFetch(input, init)
    }) as typeof fetch
  }
  target.gtag = () => {}
  if (target.navigator) target.navigator.sendBeacon = () => true
}

if (typeof window !== 'undefined') {
  blockCaptureSideEffects(window as unknown as Parameters<typeof blockCaptureSideEffects>[0])
}

export default function CaptureShell({
  topNav,
  activeHref,
  fixtures = null,
  frame = 'main',
  children,
}: {
  topNav: TopNavData
  activeHref: string
  /** 클라이언트 GET `/api`에 돌려줄 고정 응답. 자식의 이펙트보다 먼저 등록돼야 해 첫 렌더에서 한 번 넣는다 */
  fixtures?: ApiFixtures | null
  /**
   * 화면이 놓이는 레이아웃. `main`은 (main) 레이아웃(어두운 바탕·하단 탭바), `onboarding`은 (onboarding) 레이아웃(`PAGE_GRADIENT_BACKGROUND`, 탭바 없음)이다.
   * 트라이브 선택 화면에는 탭바가 없으므로 이 값이 없으면 서비스에 없는 «탭바가 있는 선택 화면»이 찍힌다(티켓 20261201_1446).
   */
  frame?: 'main' | 'onboarding'
  children: ReactNode
}) {
  const onboarding = frame === 'onboarding'
  const background = onboarding ? PAGE_GRADIENT_BACKGROUND : MAIN_PAGE_BACKGROUND
  useState(() => {
    setActiveFixtures(fixtures)
    return null
  })
  return (
    <ToastProvider>
      <TopNavDataProvider value={topNav}>
        <div
          data-page-base=""
          className={`min-h-dvh flex flex-col w-full max-w-[var(--app-max-width)] mx-auto relative ${onboarding ? 'text-foreground' : 'bg-background'}`}
          style={background}
        >
          <main className={onboarding ? 'flex-1 pb-[var(--spacing-safe-bottom)]' : 'flex-1 overflow-y-auto'} style={onboarding ? undefined : background}>
            <div className="min-h-dvh">{children}</div>
            {/* 실제 (main) 레이아웃과 같다: 하단 여백은 따로 두지 않고 푸터가 콘텐츠 아래를 채워, 끝까지 스크롤하면 탭바가 푸터 위에 겹친다 */}
            <Footer />
          </main>
          {!onboarding && (
            <div className="fixed inset-x-0 bottom-[var(--tabbar-bottom)] z-40 flex justify-center">
              <TabBarStatic activeHref={activeHref} />
            </div>
          )}
        </div>
      </TopNavDataProvider>
    </ToastProvider>
  )
}
