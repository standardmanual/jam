import type { MouseEvent, ReactNode } from 'react'
import Button from '@/components/ui/Button'

/**
 * 컬렉션 칸 안의 작은 알약 버튼 — 지금은 «교체»만 쓴다(티켓 20261104_2153, 채원 사전 판정).
 * «빼기»·«추가»는 2026-11-09부터 칸 우측 상단의 원 버튼(`SlotCircleButton`)이 맡아 `neutral` 호출부와 «추가» 호출부가 없다(tone은 남겨 둔다).
 * 정본 `Button size="xs"`를 감싼 얇은 래퍼다(티켓 20261126_1408). 호출부는 색 의도(`tone`)만 고른다.
 * - `accent`: 장착 쪽 양성 행동(교체·추가). `Button primary surface="dark"` — 흰 알약 + 검정 글자다(티켓 20261129_1645, 사용자 지시 2026-11-29).
 *   이전에는 `surface="sub"`(--action 쌍)였는데, 컬렉션 상세 티켓 안쪽 구간이 `bg-accent`가 아닌 버튼의 글자를 잉크색으로 덮어(`BadgeTicket.module.css`
 *   `.faceKeepCards`) 검정 알약 위 글자가 검정이 되어 보이지 않았다. 흰 면 + 잉크색 글자는 그 규칙과 같은 방향이라 충돌하지 않는다.
 * - `neutral`: 취소성 행동(빼기). `Button secondary`
 * 알약은 `inline-flex`라 `mx-auto`로는 가운데에 서지 않는다. 가운데 정렬은 감싸는 `flex justify-center` 줄이 맡는다.
 * 격자 카드 전체가 링크라 `preventDefault`/`stopPropagation`은 호출부 `onClick`이 맡는다.
 */
type SlotActionPillTone = 'accent' | 'neutral'

interface SlotActionPillProps {
  tone: SlotActionPillTone
  /** 해당 칸의 요청이 진행 중 — 라벨 대신 «…»를 보이고 비활성이 된다 */
  pending?: boolean
  disabled?: boolean
  onClick: (e: MouseEvent<HTMLButtonElement>) => void
  children: ReactNode
}

export default function SlotActionPill({ tone, pending = false, disabled = false, onClick, children }: SlotActionPillProps) {
  return (
    <div className="flex justify-center">
      <Button
        size="xs"
        variant={tone === 'accent' ? 'primary' : 'secondary'}
        surface={tone === 'accent' ? 'dark' : undefined}
        onClick={onClick}
        disabled={pending || disabled}
      >
        {pending ? '…' : children}
      </Button>
    </div>
  )
}
