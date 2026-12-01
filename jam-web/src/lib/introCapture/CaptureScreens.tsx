import ChapterGaugeSection from '@/components/chapter/ChapterGaugeSection'
import TopNav from '@/components/ui/TopNav'
import TodayGreeting from '@/app/(main)/TodayGreeting'
import TodayStatusStrip from '@/app/(main)/TodayStatusStrip'
import TodayCardStack from '@/app/(main)/TodayCardStack'
import MissionDetailClient from '@/app/(main)/missions/[id]/MissionDetailClient'
import type { ComponentProps, ReactNode } from 'react'
import NotificationsClient from '@/app/(main)/notifications/NotificationsClient'
import SlotGrid from '@/app/(main)/collections/[id]/SlotGrid'
import CollectionTicketPhoto from '@/app/(main)/collections/[id]/CollectionTicketPhoto'
import BadgeTicket, { TicketTone } from '@/app/(main)/badges/[id]/BadgeTicket'
import { TicketTitleBoxesView } from '@/app/(main)/badges/[id]/TicketTitleBoxes'
import { deriveCoverTicketColor } from '@/lib/badgeTicket/ticketColor'
import CombineClient from '@/app/(main)/combine/CombineClient'
import { CaptureDropSheet, CaptureFakeMap, CapturePickupSheet, CapturePoiCard, CaptureTribeStep } from './CaptureClientParts'
import FeedSection from '@/app/(main)/FeedSection'
import BadgesClient from '@/app/(main)/badges/BadgesClient'
import DropsClient from '@/app/(main)/drops/DropsClient'
import MissionsListClient from '@/app/(main)/missions/MissionsListClient'
import ProfileClient from '@/app/(main)/profile/ProfileClient'
import InventoryGrid from '@/components/inventory/InventoryGrid'
import Button from '@/components/ui/Button'
import ProgressCountBar from '@/components/ui/ProgressCountBar'
import { EmptyState } from '@/components/ui/EmptyState'
import { MixingBowlIcon, ArrowDownIcon, ArrowUpIcon } from '@/components/ui/icons'
import { d } from '@/lib/i18n'
import CaptureShell from './CaptureShell'
import { DEMO_TOP_NAV } from './demoUser'
import type { TopNavData } from '@/lib/topNavData'
import type { ApiFixtures } from './apiFixtures'
import type { CaptureMapConfig } from './mapScenes'
import type {
  BadgesScreenProps,
  CombineScreenProps,
  FeedScreenProps,
  TribeScreenProps,
  CollectionScreenProps,
  InventoryScreenProps,
  MissionsListScreenProps,
  NewsScreenProps,
  PoiCardScreenProps,
  ProfileScreenProps,
  TodayScreenProps,
} from './buildProps'

/**
 * 캡처 화면 두 가지. 서버 페이지가 하던 배치(`(main)/page.tsx` 100~147행)를 같은 클래스로 따른다.
 * 서버 컴포넌트다. 클라이언트 경계는 CaptureShell 하나이고, 동작 막기가 거기서 모듈 맨 위에 걸린다.
 */
export function TodayCapture({
  fixtures = null,
  overlay = null,
  topNav = DEMO_TOP_NAV,
  ...props
}: TodayScreenProps & { fixtures?: ApiFixtures | null; overlay?: ReactNode; /** 상단 바 값. Strava 미연동 화면(철학 ③)만 바꾼다 */ topNav?: TopNavData }) {
  return (
    <CaptureShell topNav={topNav} activeHref="/" fixtures={fixtures}>
      <div className="min-h-full text-foreground">
        <TopNav logo syncStyle="pill" />
        <div className="px-4 pt-4 pb-6 flex flex-col gap-5">
          <TodayGreeting displayName={props.displayName} />
          <div className="flex flex-col gap-3">
            <ChapterGaugeSection chapter={props.chapter} blocked={null} />
            {/* 캡처가 «진행» 칸 자리 좌표를 재는 감싸개(화면에는 영향이 없다) */}
            <div data-capture="today-status">
              <TodayStatusStrip {...props.status} />
            </div>
            {/* 캡처가 카드 자리 좌표를 재는 감싸개(화면에는 영향이 없다) */}
            <div data-capture="today-cards">
              <TodayCardStack cards={props.cards} />
            </div>
          </div>
        </div>
      </div>
      {overlay}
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

/** 배지(탭 3개). 탭은 주소의 ?tab=으로 고른다(실제 화면과 같다) */
export function BadgesCapture({ initialTab, ...props }: BadgesScreenProps) {
  return (
    <CaptureShell topNav={DEMO_TOP_NAV} activeHref="/badges">
      <BadgesClient {...props} initialTab={initialTab} />
    </CaptureShell>
  )
}

/**
 * 체크인(지도·마커·장소 카드). 지도 층은 네이버 스크립트 대신 제공받은 이미지를 까는 대체 모듈(`fakeNaverMaps.ts`)이 맡고,
 * 마커·장소·카드 속 드랍은 고정 응답이 채운다. 화면 구성(상단 바·탭바·내 위치 단추·장소 카드)은 실제 `DropsClient` 그대로다(티켓 20261201_1718).
 */
export function CheckinCapture({ fixtures, map, focusPoi = null }: { fixtures: ApiFixtures; map: CaptureMapConfig; /** 장소 카드가 열린 장면의 장소. 지도 카메라가 이 장소로 옮겨 간다(실제 알림 착지점과 같은 값) */ focusPoi?: { id: string; latitude: number; longitude: number } | null }) {
  return (
    <CaptureShell topNav={DEMO_TOP_NAV} activeHref="/drops" fixtures={fixtures}>
      <CaptureFakeMap config={map}>
        <DropsClient focusPoi={focusPoi} />
      </CaptureFakeMap>
    </CaptureShell>
  )
}

export function MissionsCapture(props: MissionsListScreenProps) {
  return (
    <CaptureShell topNav={DEMO_TOP_NAV} activeHref="/missions">
      <MissionsListClient {...props} />
    </CaptureShell>
  )
}

/** 인벤토리. 서버 페이지(`(main)/inventory/page.tsx`)의 배치를 같은 클래스로 따른다(DB를 읽는 부분만 props로 대신한다) */
export function InventoryCapture({ items, usedSlots, maxSlots }: InventoryScreenProps) {
  const remainingSlots = Math.max(0, maxSlots - usedSlots)
  return (
    <CaptureShell topNav={DEMO_TOP_NAV} activeHref="/inventory">
      <div className="min-h-full text-foreground">
        <TopNav logo logoText={d.inventory.title} />
        <div className="px-4 pt-4 pb-6">
          <div className="mb-5">
            <h1 className="sr-only">{d.inventory.title}</h1>
            <div className="flex gap-2">
              <Button href="/combine" variant="dim" fullWidth className="bg-background-inverse! text-point-text! font-bold! flex-1 min-w-0 whitespace-nowrap">
                <MixingBowlIcon className="w-5 h-5 shrink-0" />
                {d.inventory.combineButton}
              </Button>
              <Button href="/combine?view=tier-up" variant="dim" fullWidth className="bg-background-inverse! text-point-text! font-bold! flex-1 min-w-0 whitespace-nowrap">
                <ArrowUpIcon className="w-5 h-5 shrink-0" />
                {d.combine.tierUp.title}
              </Button>
            </div>
            <div className="mt-3">
              <ProgressCountBar percent={Math.min(100, (usedSlots / maxSlots) * 100)} current={usedSlots} total={maxSlots} color="var(--capsule-fill)" />
            </div>
          </div>
          {items.length === 0 ? (
            <EmptyState icon={<ArrowDownIcon className="w-8 h-8" />} title={d.inventory.emptyTitle} description={d.inventory.emptyBody} />
          ) : (
            <InventoryGrid items={items} mode="navigate" emptySlots={remainingSlots} fillScreen />
          )}
        </div>
      </div>
    </CaptureShell>
  )
}

/** 소식(티켓 20261201_0201 C-3). 읽음 처리 요청은 CaptureShell이 거절하고 화면은 그 실패를 무시한다 */
export function NewsCapture(props: NewsScreenProps) {
  return (
    <CaptureShell topNav={DEMO_TOP_NAV} activeHref="/notifications">
      <NotificationsClient {...props} />
    </CaptureShell>
  )
}

/** 장소 카드(지도 없는 배경). 지도 위 장소 카드는 사용자가 준 지도 캡처가 대신한다 */
export function PoiCardCapture(props: PoiCardScreenProps) {
  return (
    <CaptureShell topNav={DEMO_TOP_NAV} activeHref="/drops">
      <CapturePoiCard {...props} />
    </CaptureShell>
  )
}

/** 장소 카드 위에 픽업 시트가 열린 화면(시나리오 A). 지도 없는 배경이고 값은 props로만 받는다 */
export function PoiPickupSheetCapture(props: ComponentProps<typeof CapturePickupSheet>) {
  return (
    <CaptureShell topNav={DEMO_TOP_NAV} activeHref="/drops">
      <CapturePickupSheet {...props} />
    </CaptureShell>
  )
}

/** 장소 카드 위에 드랍 개체 선택 시트가 열린 화면(시나리오 A) */
export function PoiDropSheetCapture(props: ComponentProps<typeof CaptureDropSheet>) {
  return (
    <CaptureShell topNav={DEMO_TOP_NAV} activeHref="/drops">
      <CaptureDropSheet {...props} />
    </CaptureShell>
  )
}

/** 컬렉션 상세. 서버 페이지(`(main)/collections/[id]/page.tsx`)의 티켓·진행·칸 배치를 같은 클래스로 따른다(DB를 읽는 부분만 props로 대신한다) */
export function CollectionCapture({ name, imageUrl, coverBgHex, slots, filled, total }: CollectionScreenProps) {
  const completed = filled >= total
  const ticketColor = deriveCoverTicketColor(coverBgHex ?? undefined)
  return (
    <CaptureShell topNav={DEMO_TOP_NAV} activeHref="/badges">
      <div className="min-h-dvh text-foreground bg-background pb-6">
        <TopNav title={name} backHref="/badges?tab=collection" />
        <BadgeTicket
          color={ticketColor}
          kindLabel={d.itembooks.ticketKind}
          dateText={null}
          photo={<CollectionTicketPhoto name={name} imageUrl={imageUrl} />}
          afterPhoto={
            <>
              <TicketTitleBoxesView name={name} />
              <div className="relative z-10 px-4 pb-6">
                {completed ? (
                  <div className="flex flex-col items-center gap-1.5 rounded-2xl bg-accent p-5 text-center">
                    <p className="text-xl/normal font-bold break-keep wrap-break-word text-balance" style={{ color: 'var(--accent-foreground)' }}>
                      {d.itembooks.completedTitle}
                    </p>
                    <p className="text-sm/normal break-keep wrap-break-word" style={{ color: 'var(--accent-foreground)', opacity: 0.7 }}>
                      {d.itembooks.completedBody}
                    </p>
                  </div>
                ) : (
                  <ProgressCountBar percent={Math.round((filled / total) * 100)} current={filled} total={total} color="var(--capsule-fill)" />
                )}
              </div>
            </>
          }
          body={
            <div className="relative z-10 flex flex-col gap-5 px-4 pb-6">
              <TicketTone tone="face" keepCards className="flex flex-col gap-3">
                <div data-capture="collection-grid">
                  <SlotGrid itemBookId="demo-collection" badgeSlots={slots} slotCount={filled} completed={completed} />
                </div>
              </TicketTone>
            </div>
          }
        />
      </div>
    </CaptureShell>
  )
}

/** 프로필(다른 유저 프로필 화면: «트라이브 · 챕터 N» 줄 포함) */
export function ProfileCapture(props: ProfileScreenProps) {
  return (
    <CaptureShell topNav={DEMO_TOP_NAV} activeHref="/profile">
      <ProfileClient {...props} />
    </CaptureShell>
  )
}

/**
 * 믹스 화면(티켓 20261201_1042, 시나리오 C). 서버 페이지가 넘기던 props로 실제 `CombineClient`를 그대로 그린다.
 * 재료 칸을 채우는 눌림은 주소가 아니라 capture.mjs의 클릭 단계로 만든다. overlay는 믹스 성공 뒤 결과 획득 연출이다.
 */
export function CombineCapture({ overlay = null, ...props }: CombineScreenProps & { overlay?: ReactNode }) {
  return (
    <CaptureShell topNav={DEMO_TOP_NAV} activeHref="/inventory">
      <CombineClient {...props} />
      {overlay}
    </CaptureShell>
  )
}

/**
 * 상단 바(동기화 알약)만 있는 화면(티켓 20261201_1042, 시나리오 C ㉒). 투데이는 소속 트라이브가 보이므로 쓰지 않는다.
 * overlay는 동기화로 아이템 배지를 획득한 연출이다. 상단 바는 투데이와 같은 `TopNav`다.
 */
export function SyncBarCapture({ overlay = null }: { overlay?: ReactNode }) {
  return (
    <CaptureShell topNav={DEMO_TOP_NAV} activeHref="/">
      <div className="min-h-full text-foreground">
        <TopNav logo syncStyle="pill" />
      </div>
      {overlay}
    </CaptureShell>
  )
}

/**
 * 친구 활동 피드(티켓 20261201_1446, 철학 ④). `(main)/feed/page.tsx`의 배치(TopNav·`px-4 pt-4 pb-6`·`FeedSection`)를 같은 클래스로 따르고 DB를 읽는 부분만 props로 대신한다.
 * 탭바는 실제처럼 어느 탭도 켜지지 않는다(`/feed`는 탭 주소가 아니다). 캡처가 행 목록 좌표를 재는 감싸개 `data-capture="feed"`는 화면에 영향이 없다.
 */
export function FeedCapture({ feedItems, friendProfileHrefs }: FeedScreenProps) {
  return (
    <CaptureShell topNav={DEMO_TOP_NAV} activeHref="/feed">
      <div className="min-h-full text-foreground">
        <TopNav title={d.feed.friendFeedTitle} />
        <div className="px-4 pt-4 pb-6">
          <div data-capture="feed">
            <FeedSection feedItems={feedItems} title={d.feed.friendFeedTitle} friendProfileHrefs={friendProfileHrefs} />
          </div>
        </div>
      </div>
    </CaptureShell>
  )
}

/** 온보딩 트라이브 고르기(티켓 20261201_1446, 철학 ⑤). 실제 (onboarding) 레이아웃처럼 하단 탭바가 없고 배경이 다르다 */
export function TribeCapture({ tribes, selectedTribeId }: TribeScreenProps) {
  return (
    <CaptureShell topNav={DEMO_TOP_NAV} activeHref="" frame="onboarding">
      <CaptureTribeStep tribes={tribes} selectedTribeId={selectedTribeId} />
    </CaptureShell>
  )
}
