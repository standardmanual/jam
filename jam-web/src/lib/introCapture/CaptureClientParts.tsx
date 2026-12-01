'use client'

import { useState, type ReactNode } from 'react'
import { PoiCard } from '@/components/PoiCarouselModal'
import BadgeRevealOverlay, { type RevealBadge } from '@/components/BadgeRevealOverlay'
import type { NearbyPoi } from '@/types/drops'
import BadgeDetailSheet, { type PickupDrop } from '@/app/(main)/drops/BadgeDetailSheet'
import ItemCandidateSheet from '@/components/inventory/ItemCandidateSheet'
import type { BadgeRarity } from '@/types/database'
import TribeStep, { type TribeOption } from '@/app/(onboarding)/onboarding/TribeStep'
import { installFakeGeolocation, installFakeNaverMaps } from './fakeNaverMaps'
import type { CaptureMapConfig } from './mapScenes'

/**
 * 함수 props가 필요한 실제 화면 부품을 서버 컴포넌트(CaptureScreens)에서 쓰기 위한 클라이언트 얇은 껍질 (티켓 20261201_0201 C-3).
 * 화면 컴포넌트는 고치지 않고, 눌러도 아무 일도 하지 않는 빈 함수와 고정 값만 넘긴다.
 */
const noop = () => {}

/** 장소 카드(지도 없는 배경). 드랍된 배지 목록 상태를 값으로 고정한다 */
export function CapturePoiCard({ poi, drops }: { poi: NearbyPoi; drops: PickupDrop[] }) {
  return (
    <div data-capture="poi-card" className="px-4 pt-24 pb-6">
      <PoiCard
        poi={poi}
        isActive
        drops={drops}
        loading={false}
        showInventory={false}
        inventoryLoading={false}
        pendingDropItem={null}
        dropping={false}
        dropGridItems={[]}
        onOpenInventory={noop}
        onSelectPickupGroup={noop}
        onClose={noop}
      />
    </div>
  )
}

/** 장소 카드 위에 실제 픽업 시트(`BadgeDetailSheet`)가 열린 상태(시나리오 A). 눌러도 아무 일도 하지 않는다 */
export function CapturePickupSheet({ poi, drops, drop }: { poi: NearbyPoi; drops: PickupDrop[]; drop: PickupDrop }) {
  return (
    <>
      <CapturePoiCard poi={poi} drops={drops} />
      <BadgeDetailSheet drop={drop} poiName={poi.name} pickingUp={false} onPickup={noop} onCancel={noop} />
    </>
  )
}

/** 장소 카드 위에 실제 개체 선택 시트(`ItemCandidateSheet`)가 열린 상태(시나리오 A 드랍). 같은 배지의 개체 일련번호로 고른다 */
export function CaptureDropSheet({
  poi,
  badgeName,
  badgeImageUrl,
  rarity,
  candidates,
}: {
  poi: NearbyPoi
  badgeName: string
  badgeImageUrl: string | null
  rarity: BadgeRarity
  candidates: Array<{ id: string; serial_number: number; serial_prefix: string | null; expires_at: string | null }>
}) {
  return (
    <>
      <CapturePoiCard poi={poi} drops={[]} />
      <ItemCandidateSheet open onClose={noop} badgeName={badgeName} rarity={rarity} badgeImageUrl={badgeImageUrl} candidates={candidates} onSelect={noop} />
    </>
  )
}

/** 동기화로 배지를 받은 뒤의 획득 연출(체크인 배지 한 장). 닫기 요청은 아무 일도 하지 않는다. jamEarned가 양수면 마지막에 JAM 카드가 붙는다(오픈 마디 ②) */
export function CaptureRevealOverlay({ items, jamEarned = 0 }: { items: RevealBadge[]; jamEarned?: number }) {
  return <BadgeRevealOverlay open items={items} moreCount={0} profileHref="/profile" jamEarned={jamEarned} onClose={noop} />
}

/**
 * 온보딩 트라이브 고르기 화면(`TribeStep`, 철학 마디 ⑤, 티켓 20261201_1446). 읽기 끝난 상태(`ready`)·제출 안 함·오류 없음으로 고정하고 콜백은 빈 함수다.
 * 선택은 눌러서 만들지 않고 `selectedTribeId` 값으로 만든다(실제와 같이 선택 카드가 `inverse` 면이고 `aria-checked`가 붙는다).
 */
export function CaptureTribeStep({ tribes, selectedTribeId }: { tribes: TribeOption[]; selectedTribeId: string | null }) {
  return (
    <TribeStep
      tribesState={{ kind: 'ready', tribes }}
      selectedTribeId={selectedTribeId}
      submitting={false}
      loggingOut={false}
      error=""
      showGateHint={false}
      onSelect={noop}
      onFinish={noop}
      onBack={noop}
      onRetry={noop}
      onLogout={noop}
    />
  )
}

/**
 * 체크인 화면 아래에 지도 대체 모듈을 끼운다(티켓 20261201_1718 C-6). 실제 `MapView`는 `window.naver?.maps`가 있으면 네이버 스크립트를 부르지 않고 그 값을 쓴다.
 * 자식의 이펙트(지도 초기화·위치 조회)보다 먼저 끼워야 하므로 첫 렌더에서 한 번 넣는다. 서버 렌더에는 창이 없어 건너뛴다.
 */
export function CaptureFakeMap({ config, children }: { config: CaptureMapConfig; children: ReactNode }) {
  useState(() => {
    if (typeof window !== 'undefined') {
      installFakeNaverMaps(window, config)
      installFakeGeolocation(window.navigator, config.user)
    }
    return null
  })
  return <>{children}</>
}
