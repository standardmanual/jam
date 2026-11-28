'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Input } from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import { d } from '@/lib/i18n'

interface UserSearchBarProps {
  /** 검색 결과 페이지 등에서 초기 검색어를 채워둘 때 사용 */
  defaultValue?: string
}

/** 입력칸 안쪽 여백·높이: 안쪽 «검색» 버튼(26px)에 맞춰 입력칸 전체 높이를 32px로 줄인다 */
const FIELD_STYLE = { padding: '2px 2px 2px 12px', minHeight: 32 } as const

/** «검색» 버튼 — xs 크기의 인라인 스타일을 덮어 높이 26px로 줄인다 */
const BUTTON_STYLE = {
  minHeight: 26,
  paddingTop: 3,
  paddingBottom: 3,
  paddingLeft: 12,
  paddingRight: 12,
} as const

/**
 * 유저 검색칸 — 회색 면 입력칸(`Input fill="filled"`) 안쪽 오른쪽에 «검색» 버튼을 둔 한 덩어리다.
 * 안내 글자(placeholder)와 돋보기 아이콘이 없다(접근 이름 «유저 검색»은 aria-label). 제출하면 `/search?q=`로 이동한다.
 * 내 프로필의 팔로워·팔로잉 목록 위와 `/search` 검색 결과 화면에서 쓴다(티켓 20261128_1837. 이전 크기 옵션 default·compact·mini는 mini 하나로 합쳤다).
 */
export default function UserSearchBar({ defaultValue = '' }: UserSearchBarProps) {
  const router = useRouter()
  const [q, setQ] = useState(defaultValue)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = q.trim()
    if (!trimmed) return // 빈 검색어·공백만이면 제출 무시
    router.push(`/search?q=${encodeURIComponent(trimmed)}`)
  }

  return (
    <form onSubmit={handleSubmit}>
      <Input
        type="text"
        fill="filled"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        aria-label={d.today.searchAriaLabel}
        containerStyle={FIELD_STYLE}
        trailing={
          <Button type="submit" variant="primary" surface="sub" size="xs" className="shrink-0" style={BUTTON_STYLE}>
            {d.today.searchButton}
          </Button>
        }
      />
    </form>
  )
}
