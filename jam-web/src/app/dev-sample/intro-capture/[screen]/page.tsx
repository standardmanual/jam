import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { introContent } from '@/lib/introCapture/content'
import { buildMissionProps, buildTodayProps } from '@/lib/introCapture/buildProps'
import { MissionCapture, TodayCapture } from '@/lib/introCapture/CaptureScreens'
import { isIntroCaptureOpen } from '@/lib/introCapture/access'

/**
 * /intro 캡처 전용 숨은 경로 (티켓 20261130_2329 C-1)
 *
 * 실제 화면 컴포넌트를 내보낸 컨텐츠·시나리오·데모 유저 값으로 그린다. DB·세션을 읽지 않고, 화면 안의 요청·계측은 `CaptureShell`이 막는다.
 * 메뉴·홈 어디에도 연결하지 않고 robots는 noindex다. 프로덕션 배포(VERCEL_ENV=production)에서는 열지 않는다 — 캡처는 카리나가 로컬 개발 서버로 하고
 * 이미지는 `public/intro/captures/`에 커밋되므로 프로덕션에서 열 이유가 없다.
 * screen: today(투데이), mission(미션 상세). 미션 «참가» 눌림은 주소가 아니라 capture.mjs의 클릭 단계로 만든다.
 */
export const metadata: Metadata = {
  title: '캡처 경로',
  robots: { index: false, follow: false },
}

export default async function IntroCapturePage({ params }: { params: Promise<{ screen: string }> }) {
  if (!isIntroCaptureOpen()) notFound()
  const { screen } = await params
  if (screen === 'today') return <TodayCapture {...buildTodayProps(introContent)} />
  if (screen === 'mission') return <MissionCapture {...buildMissionProps(introContent)} />
  notFound()
}
