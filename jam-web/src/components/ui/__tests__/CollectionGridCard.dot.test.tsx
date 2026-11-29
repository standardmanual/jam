/**
 * CollectionGridCard 레드 닷 (티켓 20261129_1058)
 * `showDot`이면 카드 우상단에 알림 종과 같은 모양(8px 원, --jam-red)의 점이 뜨고, 아니면 DOM에 없다.
 *
 * 실행: cd jam-web && npx vitest run src/components/ui/__tests__/CollectionGridCard.dot.test.tsx
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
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

describe('레드 닷과 «+» 원 버튼은 같은 판정을 쓴다', () => {
  const strip = (src: string) => src.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
  const root = join(__dirname, '..', '..', '..')
  const grid = strip(readFileSync(join(root, 'app/(main)/collections/[id]/SlotGrid.tsx'), 'utf8'))
  const list = strip(readFileSync(join(root, 'app/(main)/badges/page.tsx'), 'utf8'))

  it('«+» 버튼은 isSlottableCell(칸)이고 읽기 전용이 아닐 때만 그려진다', () => {
    expect(grid).toContain('const isSlottable = isSlottableCell(badgeSlot)')
    expect(grid).toMatch(/\{isSlottable && !readOnly && \(\s*<SlotCircleButton\s+icon="plus"/)
  })

  it('목록 카드의 점도 같은 isSlottableCell로 정한다(본인 화면이라 읽기 전용이 아니다)', () => {
    expect(list).toMatch(/\.some\(isSlottableCell\)/)
    expect(list).toContain('hasSlottable: slottableBookIds.has(book.id)')
  })
})
