'use client'

import type { ReactNode } from 'react'
import { ToastProvider } from '@/components/ui/Toast'
import { TabBarStatic } from '@/components/ui/TabBar'
import Footer from '@/components/ui/Footer'
import { TopNavDataProvider, type TopNavData } from '@/lib/topNavData'
import { MAIN_PAGE_BACKGROUND } from '@/lib/pageBackground'

/**
 * /intro 캡처 경로의 문맥 감싸기와 «동작 막기» (티켓 20261130_2329 C-1)
 *
 * (main) 레이아웃이 주던 문맥(토스트·상단 메뉴 값·바탕 래퍼·하단 탭)을 데모 값으로 다시 감싼다. 화면 컴포넌트는 고치지 않는다.
 *
 * 동작 막기: 화면 안의 노출·클릭 기록, 미션 «참가» 요청, 분석 전송이 나가지 않게 이 파일이 불러와지는 순간 막는다.
 * 자식의 이펙트가 부모보다 먼저 돌기 때문에 컴포넌트 안이 아니라 모듈 맨 위에서 바꾼다.
 * - `/api/` 요청 fetch는 거절한다(다른 요청은 Next 자체 동작이라 그대로 둔다).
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
      if (path.startsWith('/api/')) return Promise.reject(new Error('캡처 경로에서는 API 요청을 보내지 않아요'))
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
  children,
}: {
  topNav: TopNavData
  activeHref: string
  children: ReactNode
}) {
  return (
    <ToastProvider>
      <TopNavDataProvider value={topNav}>
        <div
          data-page-base=""
          className="min-h-dvh flex flex-col w-full max-w-[var(--app-max-width)] mx-auto relative bg-background"
          style={MAIN_PAGE_BACKGROUND}
        >
          <main className="flex-1 overflow-y-auto" style={MAIN_PAGE_BACKGROUND}>
            <div className="min-h-dvh">{children}</div>
            {/* 실제 (main) 레이아웃과 같다: 하단 여백은 따로 두지 않고 푸터가 콘텐츠 아래를 채워, 끝까지 스크롤하면 탭바가 푸터 위에 겹친다 */}
            <Footer />
          </main>
          <div className="fixed inset-x-0 bottom-[var(--tabbar-bottom)] z-40 flex justify-center">
            <TabBarStatic activeHref={activeHref} />
          </div>
        </div>
      </TopNavDataProvider>
    </ToastProvider>
  )
}
