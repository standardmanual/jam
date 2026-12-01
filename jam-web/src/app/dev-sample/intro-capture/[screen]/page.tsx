import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { introContent } from '@/lib/introCapture/content'
import { d } from '@/lib/i18n'
import {
  buildBadgesProps,
  buildCollectionProps,
  buildFeedProps,
  buildStravaTodayProps,
  buildTribeProps,
  buildCombineProps,
  buildCombineResultItems,
  COMBINE_FILLED_STEPS,
  buildGaugeTodayProps,
  buildNewsProps,
  buildOpenRevealItems,
  buildOpenTodayProps,
  buildPoiCardProps,
  buildRelayDropCandidates,
  buildRelayMissionProps,
  buildRelayNewsProps,
  buildRelayPickupDrop,
  buildRelayPoiCardProps,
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
import { buildMapScene, MAP_SCENE_IDS, scenarioPoiVariants } from '@/lib/introCapture/mapScenes'
import {
  BadgesCapture,
  CheckinCapture,
  CollectionCapture,
  FeedCapture,
  TribeCapture,
  CombineCapture,
  SyncBarCapture,
  NewsCapture,
  PoiCardCapture,
  PoiDropSheetCapture,
  PoiPickupSheetCapture,
  InventoryCapture,
  MissionCapture,
  MissionsCapture,
  ProfileCapture,
  TodayCapture,
} from '@/lib/introCapture/CaptureScreens'
import { isIntroCaptureOpen } from '@/lib/introCapture/access'
import CaptureMini from '@/lib/introCapture/CaptureMini'
import { DEMO_TOP_NAV_NO_STRAVA } from '@/lib/introCapture/demoUser'
import { OPEN_REVEAL_JAM, SCENARIO_A_POI_IDS, SCENARIO_C_BOOK_ID, SCENARIO_C_POI_IDS, SCENARIO_C_RECIPE_ID } from '@/lib/introCapture/scenario'

/**
 * /intro 캡처 전용 숨은 경로 (티켓 20261130_2329 C-1)
 *
 * 실제 화면 컴포넌트를 내보낸 컨텐츠·시나리오·데모 유저 값으로 그린다. DB·세션을 읽지 않고, 화면 안의 요청·계측은 `CaptureShell`이 막는다.
 * 메뉴·홈 어디에도 연결하지 않고 robots는 noindex다. 프로덕션 배포(VERCEL_ENV=production)에서는 열지 않는다 — 캡처는 카리나가 로컬 개발 서버로 하고
 * 이미지는 `public/intro/captures/`에 커밋되므로 프로덕션에서 열 이유가 없다.
 * screen: today(투데이), mission(미션 상세), badges(?tab=activity|collection|checkin), checkin(지도, ?v=card|pins|limited|piece-1|piece-2-empty|piece-2: 제공받은 지도 이미지 위의 장면, 티켓 20261201_1718), missions(목록), inventory(빈 칸 있음),
 * inventory-filled(빈 칸 하나가 채워짐), profile.
 * 시나리오 C(티켓 20261201_1042): combine?filled=0|1|3|5(믹스 화면, 칸 채움은 클릭 단계), combine-result(믹스 성공 획득 연출), sync-pill(상단 바 동기화 알약만),
 * 오픈 ②(티켓 20261201_1443): today?open=1(실제 홈 피드 카드 «이번 시즌 최대 400P 미션»), reveal?open=1(배지 카드 3장 + JAM 카드 획득 연출, 카드 번호는 방향키 단계).
 * 철학 ③④⑤(티켓 20261201_1446): today?strava=none(Strava 미연동 «진행» 칸, 미연동 상단 바), feed(친구 활동 피드), tribe?pick=0..5(온보딩 트라이브 고르기, 0은 선택 없음, 1~5는 그 번째 트라이브 선택).
 * reveal?badge=usb(동기화로 아이템 배지를 획득한 연출, 투데이 없음), poi-card?v=hapjeong|hongdae(재료가 드랍된 장소 카드). 시나리오 A(티켓 20261201_1256): mission?relay=1(실제 미션 상세), poi-card?v=relay-namsan|relay-namsan-empty|relay-bukak-empty|relay-bukak-mine, poi-sheet?v=relay-pickup|relay-drop(장소 카드 위 시트), news?relay=1(픽업 소식). 미션 «참가» 눌림·마커 눌림은 주소가 아니라 capture.mjs의 클릭 단계로 만든다.
 */
export const metadata: Metadata = {
  title: '캡처 경로',
  robots: { index: false, follow: false },
}

type PageProps = {
  params: Promise<{ screen: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

/**
 * `?mini=1`(티켓 20261201_1850 C-7)이면 같은 화면을 미니 모드로 바꾸는 클라이언트 부품(`CaptureMini`)을 함께 놓는다.
 * 서비스 화면 컴포넌트는 그대로이고, 글자를 막대로·배지 그림을 작게 바꾸는 일은 화면이 그려진 뒤 이 부품이 한다.
 */
export default async function IntroCapturePage(props: PageProps) {
  if (!isIntroCaptureOpen()) notFound()
  const screen = await renderScreen(props)
  const { mini } = await props.searchParams
  return mini === '1' ? (
    <>
      {screen}
      <CaptureMini />
    </>
  ) : (
    screen
  )
}

async function renderScreen({ params, searchParams }: PageProps) {
  const { screen } = await params
  const { tab, gauge, sync, v, n, filled, badge, recipe, relay, open, strava, pick, poi, mini } = await searchParams
  // 주소를 바꿔 보내는 곳(redirect)에서도 미니 모드를 이어 간다
  const keepMini = mini === '1' ? '&mini=1' : ''
  // 오픈 마디 ②(티켓 20261201_1443): 시나리오와 무관한 실제 홈 피드 카드가 있는 투데이(today?open=1)와 그 위의 획득 연출(reveal?open=1, 배지 카드 3장 + JAM 카드).
  // 카드 번호는 주소가 아니라 capture.mjs의 «방향키 누르기» 단계로 만든다(획득 연출은 시작 카드 번호를 받지 않는다)
  if (screen === 'today' && open === '1') return <TodayCapture {...buildOpenTodayProps(introContent)} />
  if (screen === 'reveal' && open === '1') {
    return <TodayCapture {...buildOpenTodayProps(introContent)} overlay={<CaptureRevealOverlay items={buildOpenRevealItems(introContent)} jamEarned={OPEN_REVEAL_JAM} />} />
  }
  // 철학 마디 ③: Strava를 아직 동기화하지 않은 사람의 투데이(실제 «진행» 칸 «Strava 동기화하면 시작해요», 상단 바도 미연동 모양)
  if (screen === 'today' && strava === 'none') return <TodayCapture {...buildStravaTodayProps(introContent)} topNav={DEMO_TOP_NAV_NO_STRAVA} />
  if (screen === 'feed') return <FeedCapture {...buildFeedProps(introContent)} />
  if (screen === 'tribe') {
    const count = buildTribeProps(introContent, 0).tribes.length
    const index = Number(typeof pick === 'string' ? pick : 0)
    if (!Number.isInteger(index) || index < 0 || index > Math.max(count, 5)) notFound()
    return <TribeCapture {...buildTribeProps(introContent, index)} />
  }
  if (screen === 'today') {
    const state = GAUGE_STATES.find((g) => g === gauge)
    const props = state ? buildGaugeTodayProps(introContent, state as GaugeState) : buildTodayProps(introContent)
    // ?sync=1: 동기화 알약을 누르면 요청이 나가지 않고 «진행 중»에 머문다(시나리오 D ⑭)
    const fixtures = sync === '1' ? { ...buildApiFixtures(introContent), syncHang: true } : null
    return <TodayCapture {...props} fixtures={fixtures} />
  }
  // 동기화 결과: 체크인 배지 획득 연출이 투데이 위에 떠 있는 상태(시나리오 D ⑭)
  if (screen === 'reveal' && badge !== undefined) {
    // 시나리오 C ㉒: 동기화로 아이템 배지 한 장. 투데이(트라이브가 보인다)가 아니라 상단 바만 있는 화면 위에 연출을 올린다
    if (badge !== 'usb') notFound()
    const sync = d.intro.scenarioC.syncBadge
    const items = buildRevealItems(introContent, sync.name, sync.description, { bookId: SCENARIO_C_BOOK_ID, name: sync.name, rarities: ['rare'] })
    return <SyncBarCapture overlay={<CaptureRevealOverlay items={items} />} />
  }
  if (screen === 'sync-pill') return <SyncBarCapture />
  if (screen === 'combine' || screen === 'combine-result') {
    const result = screen === 'combine-result'
    const count = Number(typeof filled === 'string' ? filled : 0)
    if (!result && !(COMBINE_FILLED_STEPS as readonly number[]).includes(count)) notFound()
    // 믹스 화면은 주소의 ?recipe=로 레시피 상세를 연다(실제 화면과 같다). 없으면 시나리오 레시피 주소로 보낸다
    if (recipe !== SCENARIO_C_RECIPE_ID) redirect(`/dev-sample/intro-capture/${screen}?recipe=${SCENARIO_C_RECIPE_ID}${result ? '' : `&filled=${count}`}${keepMini}`)
    const overlay = result ? <CaptureRevealOverlay items={buildCombineResultItems(introContent)} /> : null
    return <CombineCapture {...buildCombineProps(introContent)} overlay={overlay} />
  }
  if (screen === 'reveal') {
    const items = buildRevealItems(introContent, d.intro.scenarioD.checkinBadge.name, d.intro.scenarioD.checkinBadge.description)
    return <TodayCapture {...buildTodayProps(introContent)} overlay={<CaptureRevealOverlay items={items} />} />
  }
  // 시나리오 A: 장소 카드(남산·북악산)와 그 위에 열린 시트. 장소 행은 id로 고른다
  if (screen === 'poi-card' && typeof v === 'string' && v.startsWith('relay-')) {
    const cards: Record<string, [0 | 1, 'empty' | 'dropped']> = {
      'relay-namsan-empty': [0, 'empty'],
      'relay-namsan': [0, 'dropped'],
      'relay-bukak-empty': [1, 'empty'],
      'relay-bukak-mine': [1, 'dropped'],
    }
    const hit = cards[v]
    if (!hit) notFound()
    return <PoiCardCapture {...buildRelayPoiCardProps(introContent, hit[0], hit[1], SCENARIO_A_POI_IDS[hit[0]])} />
  }
  if (screen === 'poi-sheet') {
    if (v === 'relay-pickup') {
      const card = buildRelayPoiCardProps(introContent, 0, 'dropped', SCENARIO_A_POI_IDS[0])
      return <PoiPickupSheetCapture poi={card.poi} drops={card.drops} drop={buildRelayPickupDrop(introContent, SCENARIO_A_POI_IDS[0])} />
    }
    if (v === 'relay-drop') {
      const card = buildRelayPoiCardProps(introContent, 1, 'empty', SCENARIO_A_POI_IDS[1])
      return <PoiDropSheetCapture poi={card.poi} {...buildRelayDropCandidates(introContent)} />
    }
    notFound()
  }
  if (screen === 'poi-card') {
    const variants: Record<string, { place: string; pieces: PoiPiece[]; poiId?: string }> = { ...scenarioPoiVariants() }
    // 시나리오 C: 재료가 드랍된 실제 체크인 장소(합정역·홍대입구역). 장소 행은 id로 고른다
    const c = d.intro.scenarioC
    const placeC = (i: number): { place: string; pieces: PoiPiece[]; poiId: string } => ({
      place: c.places[i].name,
      pieces: c.places[i].pieces.map((name) => ({ name, bookId: SCENARIO_C_BOOK_ID, rarities: ['rare'] })),
      poiId: SCENARIO_C_POI_IDS[i],
    })
    variants.hapjeong = placeC(0)
    variants.hongdae = placeC(1)
    const variant = variants[typeof v === 'string' ? v : '']
    if (!variant) notFound()
    return <PoiCardCapture {...buildPoiCardProps(introContent, variant.place, variant.pieces, undefined, variant.poiId)} />
  }
  if (screen === 'news' && relay === '1') return <NewsCapture {...buildRelayNewsProps(introContent)} />
  if (screen === 'news') {
    const count = Math.min(4, Math.max(1, Number(typeof n === 'string' ? n : 4) || 4))
    return <NewsCapture {...buildNewsProps(d.intro.scenarioD.newsRows, count)} />
  }
  if (screen === 'collection') {
    const count = Math.min(9, Math.max(0, Number(typeof filled === 'string' ? filled : 6) || 6))
    return <CollectionCapture {...buildCollectionProps(introContent, d.intro.scenarioB.collectionName, d.intro.scenarioB.pieces, count)} />
  }
  if (screen === 'mission' && relay === '1') return <MissionCapture {...buildRelayMissionProps(introContent)} />
  if (screen === 'mission') return <MissionCapture {...buildMissionProps(introContent)} />
  if (screen === 'badges') return <BadgesCapture {...buildBadgesProps(introContent)} initialTab={typeof tab === 'string' ? tab : undefined} />
  if (screen === 'checkin') {
    // ?v=card|pins|limited|piece-1|piece-2-empty|piece-2: 지도 장면(티켓 20261201_1718). 없으면 기본 지도.
    // 장소 카드는 주소의 ?poi=로 열린다(실제 화면과 같다). 실제 마커 누름은 /drops로 이동해 버리므로(캡처 경로 밖) 장면의 장소 주소로 바로 연다
    const sceneId = MAP_SCENE_IDS.find((id) => id === (typeof v === 'string' ? v : 'map'))
    if (!sceneId) notFound()
    const scene = buildMapScene(introContent, sceneId)
    if (scene.poi && poi !== scene.poi.id) redirect(`/dev-sample/intro-capture/checkin?v=${sceneId}&poi=${scene.poi.id}${keepMini}`)
    return <CheckinCapture fixtures={scene.fixtures} map={scene.map} focusPoi={scene.poi} />
  }
  if (screen === 'missions') return <MissionsCapture {...buildMissionsListProps(introContent)} />
  if (screen === 'inventory') return <InventoryCapture {...buildInventoryProps(introContent)} />
  if (screen === 'inventory-filled') return <InventoryCapture {...buildInventoryProps(introContent, 1)} />
  if (screen === 'profile') return <ProfileCapture {...buildProfileProps(introContent)} />
  notFound()
}
