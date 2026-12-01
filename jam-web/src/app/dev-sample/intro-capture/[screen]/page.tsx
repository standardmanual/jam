import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { introContent } from '@/lib/introCapture/content'
import { d } from '@/lib/i18n'
import {
  buildBadgesProps,
  buildCollectionProps,
  buildGaugeTodayProps,
  buildNewsProps,
  buildPoiCardProps,
  buildRevealItems,
  GAUGE_STATES,
  type PoiPiece,
  type GaugeState,
  buildInventoryProps,
  buildMissionProps,
  buildMissionsListProps,
  buildProfileProps,
  buildTodayProps,
} from '@/lib/introCapture/buildProps'
import { CaptureRevealOverlay } from '@/lib/introCapture/CaptureClientParts'
import { buildApiFixtures } from '@/lib/introCapture/apiFixtures'
import {
  BadgesCapture,
  CheckinCapture,
  CollectionCapture,
  NewsCapture,
  PoiCardCapture,
  InventoryCapture,
  MissionCapture,
  MissionsCapture,
  ProfileCapture,
  TodayCapture,
} from '@/lib/introCapture/CaptureScreens'
import { isIntroCaptureOpen } from '@/lib/introCapture/access'
import { SCENARIO_COLLECTION_BOOK_ID, SCENARIO_LIMITED_BOOK_ID } from '@/lib/introCapture/scenario'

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
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  if (!isIntroCaptureOpen()) notFound()
  const { screen } = await params
  const { tab, card, gauge, sync, v, n, filled } = await searchParams
  if (screen === 'today') {
    const state = GAUGE_STATES.find((g) => g === gauge)
    const props = state ? buildGaugeTodayProps(introContent, state as GaugeState) : buildTodayProps(introContent)
    // ?sync=1: 동기화 알약을 누르면 요청이 나가지 않고 «진행 중»에 머문다(시나리오 D ⑭)
    const fixtures = sync === '1' ? { ...buildApiFixtures(introContent), syncHang: true } : null
    return <TodayCapture {...props} fixtures={fixtures} />
  }
  // 동기화 결과: 체크인 배지 획득 연출이 투데이 위에 떠 있는 상태(시나리오 D ⑭)
  if (screen === 'reveal') {
    const items = buildRevealItems(introContent, d.intro.scenarioD.checkinBadge.name, d.intro.scenarioD.checkinBadge.description)
    return <TodayCapture {...buildTodayProps(introContent)} overlay={<CaptureRevealOverlay items={items} />} />
  }
  if (screen === 'poi-card') {
    const b = d.intro.scenarioB
    const piece = (i: number): PoiPiece => ({ name: b.pieces[i], bookId: SCENARIO_COLLECTION_BOOK_ID, rarities: ['rare'] })
    const limited: PoiPiece = { name: d.intro.scenarioD.limitedBadge.name, bookId: SCENARIO_LIMITED_BOOK_ID }
    const variants: Record<string, { place: string; pieces: PoiPiece[] }> = {
      limited: { place: d.intro.scenarioD.checkinBadge.name, pieces: [limited] },
      'piece-1': { place: b.places[0], pieces: [piece(0), piece(1), piece(2)] },
      'piece-2-empty': { place: b.places[1], pieces: [piece(3)] },
      'piece-2': { place: b.places[1], pieces: [piece(6), piece(3)] },
    }
    const variant = variants[typeof v === 'string' ? v : '']
    if (!variant) notFound()
    return <PoiCardCapture {...buildPoiCardProps(introContent, variant.place, variant.pieces)} />
  }
  if (screen === 'news') {
    const count = Math.min(4, Math.max(1, Number(typeof n === 'string' ? n : 4) || 4))
    return <NewsCapture {...buildNewsProps(d.intro.scenarioD.newsRows, count)} />
  }
  if (screen === 'collection') {
    const count = Math.min(9, Math.max(0, Number(typeof filled === 'string' ? filled : 6) || 6))
    return <CollectionCapture {...buildCollectionProps(introContent, d.intro.scenarioB.collectionName, d.intro.scenarioB.pieces, count)} />
  }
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
