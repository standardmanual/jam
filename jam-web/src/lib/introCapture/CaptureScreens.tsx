import ChapterGaugeSection from '@/components/chapter/ChapterGaugeSection'
import TopNav from '@/components/ui/TopNav'
import TodayGreeting from '@/app/(main)/TodayGreeting'
import TodayStatusStrip from '@/app/(main)/TodayStatusStrip'
import TodayCardStack from '@/app/(main)/TodayCardStack'
import MissionDetailClient from '@/app/(main)/missions/[id]/MissionDetailClient'
import type { ComponentProps } from 'react'
import CaptureShell from './CaptureShell'
import { DEMO_TOP_NAV } from './demoUser'
import type { TodayScreenProps } from './buildProps'

/**
 * 캡처 화면 두 가지. 서버 페이지가 하던 배치(`(main)/page.tsx` 100~147행)를 같은 클래스로 따른다.
 * 서버 컴포넌트다. 클라이언트 경계는 CaptureShell 하나이고, 동작 막기가 거기서 모듈 맨 위에 걸린다.
 */
export function TodayCapture(props: TodayScreenProps) {
  return (
    <CaptureShell topNav={DEMO_TOP_NAV} activeHref="/">
      <div className="min-h-full text-foreground">
        <TopNav logo syncStyle="pill" />
        <div className="px-4 pt-4 pb-6 flex flex-col gap-5">
          <TodayGreeting displayName={props.displayName} />
          <div className="flex flex-col gap-3">
            <ChapterGaugeSection chapter={props.chapter} blocked={null} />
            <TodayStatusStrip {...props.status} />
            <TodayCardStack cards={props.cards} />
          </div>
        </div>
      </div>
    </CaptureShell>
  )
}

export function MissionCapture(props: ComponentProps<typeof MissionDetailClient>) {
  return (
    <CaptureShell topNav={DEMO_TOP_NAV} activeHref="/missions">
      <MissionDetailClient {...props} />
    </CaptureShell>
  )
}
