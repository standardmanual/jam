/**
 * NameCursor 서비스 시험 (티켓 20261130_1728)
 *
 * 저장소에 jsdom이 없어 서버 렌더 마크업으로 고정한다.
 * 실행: cd jam-web && npx vitest run src/components/ui/NameCursor.test.tsx
 */
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { NameCursor, type NameCursorTone } from './NameCursor'

const TONES: NameCursorTone[] = ['blue', 'purple', 'yellow', 'green', 'red']

describe('NameCursor', () => {
  it.each(TONES)('%s는 같은 이름의 강조색 변수로 면을 칠한다', (tone) => {
    const html = renderToStaticMarkup(<NameCursor tone={tone} name="이하루" />)
    expect(html).toContain(`background:var(--jam-${tone})`)
    expect(html).toContain(`fill="var(--jam-${tone})"`)
  })

  it('이름 글자는 검정 계열 토큰이다', () => {
    const html = renderToStaticMarkup(<NameCursor tone="yellow" name="소" />)
    expect(html).toContain('color:var(--base-neutral-900)')
  })

  it('보조기술에서 숨기고 눌리지 않으며 이름은 한 줄이다', () => {
    const html = renderToStaticMarkup(<NameCursor tone="red" name="아주긴이름의러너" />)
    expect(html).toContain('aria-hidden="true"')
    expect(html).toContain('pointer-events-none')
    expect(html).toContain('whitespace-nowrap')
    expect(html).toContain('아주긴이름의러너')
  })
})
