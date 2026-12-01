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

/**
 * 입력칸 높이: 눈금(48·64)에서 한 단계 작은 48px(티켓 20261129_1619. 이전 64px는 첨부 디자인 66px의 근사치였는데 너무 커서 줄였다).
 * 안쪽 여백은 Input 기본값(4px)이라 안쪽 높이는 38px이고, «검색» 버튼은 그 안에 들어가는 xs(약 31px)다.
 */
/**
 * 면은 서비스 바탕(#262626)보다 조금 밝은 회색 `--surface-on-inverse`(흰색 15%, 바탕 위 약 #464646)이고 테두리는 투명이다(티켓 20261201_1120).
 * `fill="filled"`의 포커스 테두리는 검정이라 어두운 면에서 안 보여서, 기본 면에 테두리를 투명으로 덮고 포커스 테두리를 밝은 글자색으로 둔다.
 */
const FIELD_STYLE = { minHeight: 48, background: 'var(--surface-on-inverse)', border: '1px solid transparent' } as const
const FIELD_FOCUS_CLASS = 'focus-within:[box-shadow:inset_0_0_0_1px_var(--foreground-on-page)]'
const INPUT_TEXT_STYLE = { color: 'var(--foreground-on-page)' } as const

/**
 * 유저 검색칸 — 바탕보다 조금 밝은 회색 면 입력칸 안쪽 오른쪽에 «검색» 버튼을 둔 한 덩어리다.
 * 안내 글자(placeholder)와 돋보기 아이콘이 없다(접근 이름 «유저 검색»은 aria-label). 제출하면 `/search?q=`로 이동한다.
 * 내 프로필의 팔로워·팔로잉 목록 위와 `/search` 검색 결과 화면에서 쓴다(티켓 20261128_1837, 높이는 티켓 20261129_0933에서 64px로 키웠다가 20261129_1619에서 48px로 줄였다).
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
        value={q}
        onChange={(e) => setQ(e.target.value)}
        aria-label={d.today.searchAriaLabel}
        containerStyle={FIELD_STYLE}
        containerClassName={FIELD_FOCUS_CLASS}
        style={INPUT_TEXT_STYLE}
        trailing={
          // 어두운 면 위 primary는 page-base 규칙으로 흰 알약이 된다. 사용자가 검정 알약 유지(안 A)를 골라 밝은 면 표식으로 검정 알약을 지킨다(티켓 20261201_1120)
          <span data-light-surface className="contents">
            <Button type="submit" variant="primary" surface="sub" size="xs" className="shrink-0">
              {d.today.searchButton}
            </Button>
          </span>
        }
      />
    </form>
  )
}
