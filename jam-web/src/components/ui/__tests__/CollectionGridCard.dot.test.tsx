/**
 * CollectionGridCard 레드 닷 (티켓 20261129_1058)
 * `showDot`이면 카드 우상단에 알림 종과 같은 모양(8px 원, --jam-red)의 점이 뜨고, 아니면 DOM에 없다.
 *
 * 실행: cd jam-web && npx vitest run src/components/ui/__tests__/CollectionGridCard.dot.test.tsx
 */
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import CollectionGridCard from '../CollectionGridCard'

const base = { name: '한강 러너 컬렉션', collected: 3, total: 8 }

describe('CollectionGridCard showDot', () => {
  it('기본은 점이 없다', () => {
    const html = renderToStaticMarkup(<CollectionGridCard {...base} />)
    expect(html).not.toContain('--jam-red')
    expect(html).not.toContain('컬렉션에 추가할 수 있는 배지가 있어요')
  })

  it('켜면 우상단 안쪽에 8px 빨간 점과 스크린리더용 설명이 있다', () => {
    const html = renderToStaticMarkup(<CollectionGridCard {...base} showDot />)
    expect(html).toContain('absolute top-1 right-1 w-2 h-2 rounded-full')
    expect(html).toContain('background:var(--jam-red)')
    expect(html).toContain('aria-hidden="true"')
    expect(html).toContain('<span class="sr-only">컬렉션에 추가할 수 있는 배지가 있어요</span>')
  })

  it('점의 기준이 되도록 카드 면이 relative다', () => {
    expect(renderToStaticMarkup(<CollectionGridCard {...base} showDot />)).toMatch(/class="relative flex flex-col/)
  })
})
