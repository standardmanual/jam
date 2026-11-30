/**
 * 메뉴 마디 ⑥~⑫ (티켓 20261130_1843)
 * 실행: cd jam-web && npx vitest run src/components/intro/scenes/__tests__/menuScenes.test.tsx
 */
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { d } from '@/lib/i18n'
import { MENU_PAN_FROM_X, MENU_PAN_TO_X } from '../../introConfig'
import { DEMO_MENU_BADGES } from '../../demoData'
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

  it('판 안 배지 그림이 3번 이상 나란히 나오지 않는다', () => {
    for (let i = 2; i < DEMO_MENU_BADGES.length; i++) {
      const [a, b, c] = [DEMO_MENU_BADGES[i - 2], DEMO_MENU_BADGES[i - 1], DEMO_MENU_BADGES[i]]
      expect(a.imageUrl === b.imageUrl && b.imageUrl === c.imageUrl).toBe(false)
    }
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

  it('⑨ 캡처 파일이 없어도 글자 없는 빈 판 틀로 그려지고 지도·이미지를 부르지 않는다', () => {
    const Scene = MENU_SCENES[3].Component
    const html = renderToStaticMarkup(<Scene t={0} reduced />)
    expect(html).toContain('data-capture-panel')
    expect(html).not.toMatch(/naver|supabase|strava|<img/i)
  })
})
