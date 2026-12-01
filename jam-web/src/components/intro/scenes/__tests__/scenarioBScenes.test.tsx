/**
 * 시나리오 B 마디 ⑰~⑳ (티켓 20261130_2217, 캡처 교체 20261201_0201)
 * 캡처 파일·meta 항목이 없는 상태(빈 판 틀)에서도 장면이 깨지지 않는지 본다. 캡처가 있을 때는 scenarioScenes.captures.test.tsx.
 * 실행: cd jam-web && npx vitest run src/components/intro/scenes/__tests__/scenarioBScenes.test.tsx
 */
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { d } from '@/lib/i18n'
import { SCENARIO_B_SCENES } from '../scenarioBScenes'
import { plain, unwrapEmphasis } from './emphasisHelpers'

const html = (i: number, t: number, reduced: boolean) => {
  const Scene = SCENARIO_B_SCENES[i].Component
  return unwrapEmphasis(renderToStaticMarkup(<Scene t={t} reduced={reduced} />))
}
const s = d.intro.scenarioB

describe('SCENARIO_B_SCENES', () => {
  it('마디 4개가 8/11/13/6초(합 38초)로 시나리오 챕터에 속하고 위치 이름이 «9조각»이다', () => {
    expect(SCENARIO_B_SCENES.map((x) => x.durationMs)).toEqual([8000, 11000, 13000, 6000])
    expect(SCENARIO_B_SCENES.reduce((sum, x) => sum + x.durationMs, 0)).toBe(38000)
    expect(new Set(SCENARIO_B_SCENES.map((x) => x.chapterId))).toEqual(new Set(['scenario']))
    expect(new Set(SCENARIO_B_SCENES.map((x) => x.positionName))).toEqual(new Set([s.positionName]))
  })

  it.each([0, 1, 2, 3])('캡처 없이도 움직임 줄이기·재생 중 여러 시각에 마디 %i이 에러 없이 그려진다', (i) => {
    expect(html(i, 0, true).length).toBeGreaterThan(0)
    for (const t of [0, 500, 1500, 3200, 5000, 6500, 7500, 9000, 10500, 12500]) expect(html(i, t, false).length).toBeGreaterThan(0)
  })

  it('지도·외부 주소 요청이 없다', () => {
    for (let i = 0; i < 4; i++) {
      for (const reduced of [true, false]) expect(html(i, 7500, reduced)).not.toMatch(/naver|supabase|strava|https?:\/\//i)
    }
  })

  it('⑰ 움직임 줄이기는 «9조각»과 빈 판 틀(지도 캡처 자리)이다. 재생 0~3초는 큰 글자다', () => {
    expect(html(0, 0, true)).toContain(s.pieceWord)
    expect(html(0, 0, true)).toContain('data-capture-panel')
    expect(html(0, 1000, false)).toContain(s.scatterPhrase)
    expect(html(0, 1000, false)).toContain('var(--foreground-on-page)')
  })

  it('⑱ 0~5.4초 큰 글자는 «장소마다 한 조각씩»이고 그 뒤에는 없다', () => {
    const visible = /opacity:1;[^"]*">장소마다 한 조각씩/
    expect(html(1, 3000, false)).toMatch(visible)
    expect(html(1, 6500, false)).not.toMatch(visible)
  })

  it('⑲ 이하루 커서는 --jam-blue이고 사라진 뒤 DOM에 없다', () => {
    expect(html(2, 1000, false)).toContain('var(--jam-blue)')
    expect(html(2, 1000, false)).toContain(d.intro.philosophy.people.haru)
    expect(html(2, 4000, false)).not.toContain(d.intro.philosophy.people.haru)
    expect(html(2, 0, true)).not.toContain(d.intro.philosophy.people.haru)
  })

  it('⑳ 움직임 줄이기는 마지막 문구이고 브랜드 이름·Mystic이 없다', () => {
    const out = html(3, 0, true)
    expect(out).toContain(plain(s.completeWords[1]))
    expect(out).not.toMatch(/mystic/i)
    expect(s.completeWords[0]).toBe('완성하면 한정 {{아이템 배지}}')
  })
})
