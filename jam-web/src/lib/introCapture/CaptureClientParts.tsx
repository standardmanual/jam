'use client'

import { PoiCard } from '@/components/PoiCarouselModal'
import BadgeRevealOverlay, { type RevealBadge } from '@/components/BadgeRevealOverlay'
import type { NearbyPoi } from '@/types/drops'
import type { PickupDrop } from '@/app/(main)/drops/BadgeDetailSheet'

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

/** 동기화로 배지를 받은 뒤의 획득 연출(체크인 배지 한 장). 닫기 요청은 아무 일도 하지 않는다 */
export function CaptureRevealOverlay({ items }: { items: RevealBadge[] }) {
  return <BadgeRevealOverlay open items={items} moreCount={0} profileHref="/profile" jamEarned={0} onClose={noop} />
}
