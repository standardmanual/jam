/**
 * 음절 단위 타자 (티켓 20261130_1518)
 * 실행: cd jam-web && npx vitest run src/components/intro/motion/__tests__/TypeText.test.tsx
 */
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { splitSyllables, TypeText, visibleSyllableCount } from '../TypeText'

/** 보이는 부분(첫 번째 span)의 글자만 꺼낸다 */
function shownText(html: string): string {
  const m = html.match(/<span aria-hidden="true">([^<]*)<\/span>/)
  return m ? m[1] : ''
}

describe('splitSyllables', () => {
  it('한글은 음절 하나가 한 칸이다(자모로 쪼개지지 않는다)', () => {
    expect(splitSyllables('하던 대로')).toEqual(['하', '던', ' ', '대', '로'])
  })
  it('자모로 풀어 쓴 입력도 완성형 음절로 합쳐서 나눈다', () => {
    expect(splitSyllables('한'.normalize('NFD'))).toEqual(['한'])
  })
})

describe('visibleSyllableCount', () => {
  it('시작 전에는 0, 지난 시간에 따라 한 음절씩 늘고 전체를 넘지 않는다', () => {
    expect(visibleSyllableCount(5, 0, 100, false)).toBe(0)
    expect(visibleSyllableCount(5, 1, 100, false)).toBe(1)
    expect(visibleSyllableCount(5, 100, 100, false)).toBe(2)
    expect(visibleSyllableCount(5, 99999, 100, false)).toBe(5)
  })
  it('움직임 줄이기에서는 시작 전에도 전체가 보인다', () => {
    expect(visibleSyllableCount(5, 0, 100, true)).toBe(5)
  })
})

describe('TypeText 마크업', () => {
  it('경과 시간만큼의 음절만 보이고 접근성 이름은 전체 문장이다', () => {
    const html = renderToStaticMarkup(<TypeText text="하던 대로" elapsedMs={150} />)
    expect(shownText(html)).toBe('하던')
    expect(html).toContain('aria-label="하던 대로"')
  })
  it('움직임 줄이기에서는 바로 전체 문장이 보인다', () => {
    const html = renderToStaticMarkup(<TypeText text="하던 대로" elapsedMs={0} reduced />)
    expect(shownText(html)).toBe('하던 대로')
  })
})
