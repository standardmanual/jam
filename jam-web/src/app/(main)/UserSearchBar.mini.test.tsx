/**
 * UserSearchBar mini 크기 (티켓 20261128_1900) — 내 프로필의 팔로워·팔로잉 목록 위 검색창
 * 안내 글자(placeholder)가 없고, 입력칸은 테두리 대신 회색 면이다. 기본·compact 크기는 이전 그대로다(안내 글자, 흰 면).
 *
 * 실행: cd jam-web && npx vitest run "src/app/(main)/UserSearchBar.mini.test.tsx"
 */
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import UserSearchBar from './UserSearchBar'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
}))

describe('UserSearchBar mini', () => {
  const html = renderToStaticMarkup(<UserSearchBar size="mini" />)

  it('안내 글자가 없고 접근 이름(aria-label)은 남는다', () => {
    expect(html).toMatch(/placeholder=""|^((?!placeholder=).)*$/s)
    expect(html).toContain('aria-label="유저 검색"')
  })

  it('입력칸 면은 회색(--background-secondary)이고 테두리는 투명이다', () => {
    expect(html).toContain('background:var(--background-secondary)')
    expect(html).toContain('border:1px solid transparent')
    expect(html).not.toContain('--field-border')
  })

  it('기본 크기는 안내 글자와 흰 면 그대로다', () => {
    const base = renderToStaticMarkup(<UserSearchBar />)
    expect(base).toContain('placeholder="아이디 또는 이름으로 유저 검색"')
    expect(base).toContain('--field-border')
  })
})
