/**
 * 메뉴 마디 ⑥~⑫ (티켓 20261130_1843)
 * 실행: cd jam-web && npx vitest run src/components/intro/scenes/__tests__/menuScenes.test.tsx
 */
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { d } from '@/lib/i18n'
import { MENU_PAN_FROM_X, MENU_PAN_TO_X } from '../../introConfig'
import { MENU_SCENES } from '../menuScenes'

describe('MENU_SCENES', () => {
  it('마디 7개가 스토리보드 길이(4/5/5/5/5/5/4초)로 메뉴 챕터에 속한다', () => {
    expect(MENU_SCENES.map((s) => s.durationMs)).toEqual([4000, 5000, 5000, 5000, 5000, 5000, 4000])
    expect(new Set(MENU_SCENES.map((s) => s.chapterId))).toEqual(new Set(['menu']))
    expect(new Set(MENU_SCENES.map((s) => s.id)).size).toBe(7)
  })

  it('패닝은 왼쪽으로 흘러 끝 위치가 시작보다 작다', () => {
    expect(MENU_PAN_TO_X).toBeLessThan(MENU_PAN_FROM_X)
  })

  it.each([0, 1, 2, 3, 4, 5, 6])('움직임 줄이기에서 마디 %i이 에러 없이 그려진다', (i) => {
    const Scene = MENU_SCENES[i].Component
    const html = renderToStaticMarkup(<Scene t={0} reduced />)
    expect(html.length).toBeGreaterThan(0)
  })

  it('⑥은 탭 이름 다섯 개를 그린다', () => {
    const Scene = MENU_SCENES[0].Component
    const html = renderToStaticMarkup(<Scene t={0} reduced />)
    for (const name of [d.nav.today, d.nav.badges, d.nav.drops, d.nav.missions, d.nav.inventory]) {
      expect(html).toContain(name)
    }
  })

  it('⑨ 판이 그려지고 지도·서버를 부르지 않으며 이미지는 같은 출처 캡처 파일뿐이다', () => {
    // 캡처 파일이 없을 때 빈 판 틀로 물러서는 동작은 CapturePanel·captureMeta 시험이 맡는다. 이 시험은 캡처가 들어온 뒤에도 성립하는 조건만 본다
    const Scene = MENU_SCENES[3].Component
    const html = renderToStaticMarkup(<Scene t={0} reduced />)
    expect(html).toContain('data-capture-panel')
    expect(html).not.toMatch(/naver|supabase|strava|https?:\/\//i)
    for (const m of html.matchAll(/<img[^>]*\ssrc="([^"]*)"/g)) expect(m[1]).toMatch(/^\/intro\/captures\//)
  })
})
