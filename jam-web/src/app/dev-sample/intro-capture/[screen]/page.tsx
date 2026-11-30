import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { introContent } from '@/lib/introCapture/content'
import {
  buildBadgesProps,
  buildInventoryProps,
  buildMissionProps,
  buildMissionsListProps,
  buildProfileProps,
  buildTodayProps,
} from '@/lib/introCapture/buildProps'
import { buildApiFixtures } from '@/lib/introCapture/apiFixtures'
import {
  BadgesCapture,
  CheckinCapture,
  InventoryCapture,
  MissionCapture,
  MissionsCapture,
  ProfileCapture,
  TodayCapture,
} from '@/lib/introCapture/CaptureScreens'
import { isIntroCaptureOpen } from '@/lib/introCapture/access'

/**
 * /intro 캡처 전용 숨은 경로 (티켓 20261130_2329 C-1)
 *
 * 실제 화면 컴포넌트를 내보낸 컨텐츠·시나리오·데모 유저 값으로 그린다. DB·세션을 읽지 않고, 화면 안의 요청·계측은 `CaptureShell`이 막는다.
 * 메뉴·홈 어디에도 연결하지 않고 robots는 noindex다. 프로덕션 배포(VERCEL_ENV=production)에서는 열지 않는다 — 캡처는 카리나가 로컬 개발 서버로 하고
 * 이미지는 `public/intro/captures/`에 커밋되므로 프로덕션에서 열 이유가 없다.
 * screen: today(투데이), mission(미션 상세), badges(?tab=activity|collection|checkin), checkin(지도), missions(목록), inventory(빈 칸 있음),
 * inventory-filled(빈 칸 하나가 채워짐), profile. 미션 «참가» 눌림·마커 눌림은 주소가 아니라 capture.mjs의 클릭 단계로 만든다.
 */
export const metadata: Metadata = {
  title: '캡처 경로',
  robots: { index: false, follow: false },
}

export default async function IntroCapturePage({
  params,
  searchParams,
}: {
  params: Promise<{ screen: string }>
  searchParams: Promise<{ tab?: string | string[]; card?: string | string[] }>
}) {
  if (!isIntroCaptureOpen()) notFound()
  const { screen } = await params
  const { tab, card } = await searchParams
  if (screen === 'today') return <TodayCapture {...buildTodayProps(introContent)} />
  if (screen === 'mission') return <MissionCapture {...buildMissionProps(introContent)} />
  if (screen === 'badges') return <BadgesCapture {...buildBadgesProps(introContent)} initialTab={typeof tab === 'string' ? tab : undefined} />
  if (screen === 'checkin') {
    const fixtures = buildApiFixtures(introContent)
    // ?card=1: 마커를 눌러 장소 카드가 올라온 상태. 실제 마커 누름은 /drops로 이동해 버리므로(캡처 경로 밖) 가장 가까운 드랍 지점의 주소로 바로 연다
    if (card === '1' && fixtures.drops.pois[0]) redirect(`/dev-sample/intro-capture/checkin?poi=${fixtures.drops.pois[0].id}`)
    return <CheckinCapture fixtures={fixtures} />
  }
  if (screen === 'missions') return <MissionsCapture {...buildMissionsListProps(introContent)} />
  if (screen === 'inventory') return <InventoryCapture {...buildInventoryProps(introContent)} />
  if (screen === 'inventory-filled') return <InventoryCapture {...buildInventoryProps(introContent, 1)} />
  if (screen === 'profile') return <ProfileCapture {...buildProfileProps(introContent)} />
  notFound()
}
