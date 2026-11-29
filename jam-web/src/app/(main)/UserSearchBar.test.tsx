/**
 * UserSearchBar (티켓 20261128_1837) — 내 프로필의 팔로워·팔로잉 목록 위와 검색 결과 화면의 검색칸
 * 안내 글자(placeholder)·돋보기 아이콘이 없고, 입력칸은 테두리 대신 회색 면(Input `fill="filled"`)이며 안쪽 오른쪽에 «검색» 버튼이 있다.
 * 제출하면 `/search?q=`로 이동한다. 크기 옵션(default·compact·mini)은 없다.
 *
 * 실행: cd jam-web && npx vitest run "src/app/(main)/UserSearchBar.test.tsx"
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import UserSearchBar from './UserSearchBar'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
}))

describe('UserSearchBar', () => {
  const html = renderToStaticMarkup(<UserSearchBar />)

  it('안내 글자와 돋보기 아이콘이 없고 접근 이름(aria-label)은 남는다', () => {
    expect(html).not.toMatch(/placeholder="[^"]+"/)
    expect(html).not.toContain('<svg')
    expect(html).toContain('aria-label="유저 검색"')
  })

  it('입력칸 면은 회색(--background-secondary)이고 테두리는 투명이다', () => {
    expect(html).toContain('background:var(--background-secondary)')
    expect(html).toContain('border:1px solid transparent')
    expect(html).not.toContain('--field-border')
  })

  it('«검색» 버튼이 입력칸 안쪽 오른쪽에 있고 입력칸 높이는 48px이고 버튼은 xs다', () => {
    expect(html).toContain('>검색</button>')
    expect(html).toContain('min-height:48px')
    // xs 버튼은 인라인으로 높이 약 31px(--scale-compact)이다 — 안쪽 38px 안에 들어간다
    expect(html).toContain('calc(44px * var(--scale-compact))')
  })

  it('초기 검색어를 채울 수 있다', () => {
    expect(renderToStaticMarkup(<UserSearchBar defaultValue="minjun" />)).toContain('value="minjun"')
  })

  it('제출하면 검색 결과 페이지로 이동한다', () => {
    const src = readFileSync(join(__dirname, 'UserSearchBar.tsx'), 'utf8')
    expect(src).toContain('router.push(`/search?q=${encodeURIComponent(trimmed)}`)')
  })
})
