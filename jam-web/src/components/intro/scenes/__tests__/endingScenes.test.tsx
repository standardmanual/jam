/**
 * 마무리 마디 ㉙ (티켓 20261201_1257)
 * 실행: cd jam-web && npx vitest run src/components/intro/scenes/__tests__/endingScenes.test.tsx
 */
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { d } from '@/lib/i18n'
import { ENDING_ZOOM_AT, ENDING_ZOOM_MS } from '../../introConfig'
import { ENDING_SCENES, ENDING_TAB_HREFS, endingActiveHref } from '../endingScenes'
import { plain, unwrapEmphasis } from './emphasisHelpers'

const e = d.intro.ending
const render = (t: number, reduced: boolean) => {
  const Scene = ENDING_SCENES[0].Component
  return unwrapEmphasis(renderToStaticMarkup(<Scene t={t} reduced={reduced} actions={{ restart: () => {} }} />))
}

describe('ENDING_SCENES', () => {
  it('마디 하나, 8초, 위치 이름은 «마무리»이고 확대가 마디 안에서 끝난다', () => {
    expect(ENDING_SCENES).toHaveLength(1)
    expect(ENDING_SCENES[0].durationMs).toBe(8000)
    expect(ENDING_SCENES[0].positionName).toBe('마무리')
    expect(ENDING_ZOOM_AT + ENDING_ZOOM_MS).toBeLessThanOrEqual(ENDING_SCENES[0].durationMs)
  })

  it('켜진 칸이 왼쪽부터 차례로 옮겨 가고 확대 구간에서는 투데이로 돌아온다', () => {
    expect(endingActiveHref(0, false)).toBe('/')
    expect([3200, 3700, 4100, 4600, 5100].map((t) => endingActiveHref(t, false))).toEqual([...ENDING_TAB_HREFS])
    expect(endingActiveHref(5900, false)).toBe(ENDING_TAB_HREFS[4])
    expect(endingActiveHref(6500, false)).toBe('/')
  })

  it('움직임 줄이기: 마지막 문구·탭바·두 단추를 그린다', () => {
    const html = render(0, true)
    expect(html).toContain(plain(e.lines[1]))
    expect(html).toContain(e.start)
    expect(html).toContain(e.replay)
    expect(html).toContain('jam-tabbar')
    expect(html).toContain('href="/"')
    expect(html).not.toMatch(/scale\(9\)/)
  })

  it('재생 중: 0초에는 단추가 보이지 않고 6초 뒤에는 확대가 걸린다', () => {
    expect(render(0, false)).toMatch(/opacity:0;transform:translateY\(10px\)/)
    expect(render(ENDING_ZOOM_AT, false)).toMatch(/scale\(9\)/)
  })

  it('보이지 않는 동안 단추는 키보드 포커스와 스크린리더를 막는다(inert·aria-hidden)', () => {
    // 아직 나오기 전(0초): 두 단추 감싸개가 모두 막혀 있다
    const early = render(0, false)
    expect(early.match(/inert=""/g)?.length).toBeGreaterThanOrEqual(2)
    // 다 나온 뒤(5초): 두 단추 모두 막히지 않는다
    expect(render(5000, false)).not.toMatch(/inert=""[^>]*aria-hidden="true"[^>]*opacity:1/)
    // 확대로 사라지는 중: 다시 막힌다
    expect(render(ENDING_ZOOM_AT, false).match(/inert=""/g)?.length).toBeGreaterThanOrEqual(2)
    // 움직임 줄이기: 마지막 상태라 막지 않는다
    expect(render(0, true)).not.toMatch(/inert=""[^>]*><button|inert=""[^>]*><a/)
  })
})
