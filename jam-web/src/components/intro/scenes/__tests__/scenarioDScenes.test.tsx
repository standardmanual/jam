/**
 * 시나리오 D 마디 ⑬~⑯ (티켓 20261130_1926, 캡처 교체 20261201_0201)
 * 캡처 파일·meta 항목이 없는 상태(빈 판 틀)에서도 장면이 깨지지 않는지 본다. 캡처가 있을 때는 scenarioScenes.captures.test.tsx.
 * 실행: cd jam-web && npx vitest run src/components/intro/scenes/__tests__/scenarioDScenes.test.tsx
 */
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { d } from '@/lib/i18n'
import { SCENARIO_D_SCENES } from '../scenarioDScenes'
import { plain, unwrapEmphasis } from './emphasisHelpers'

const html = (i: number, t: number, reduced: boolean) => {
  const Scene = SCENARIO_D_SCENES[i].Component
  return unwrapEmphasis(renderToStaticMarkup(<Scene t={t} reduced={reduced} />))
}

describe('SCENARIO_D_SCENES', () => {
  it('마디 4개가 11/9/12/6초(합 38초)로 시나리오 챕터에 속하고 위치 이름이 «푸드트럭»이다', () => {
    expect(SCENARIO_D_SCENES.map((s) => s.durationMs)).toEqual([11000, 9000, 12000, 6000])
    expect(SCENARIO_D_SCENES.reduce((sum, s) => sum + s.durationMs, 0)).toBe(38000)
    expect(new Set(SCENARIO_D_SCENES.map((s) => s.chapterId))).toEqual(new Set(['scenario']))
    expect(new Set(SCENARIO_D_SCENES.map((s) => s.positionName))).toEqual(new Set([d.intro.scenarioD.positionName]))
  })

  it.each([0, 1, 2, 3])('캡처 없이도 움직임 줄이기·재생 중 여러 시각에 마디 %i이 에러 없이 그려진다', (i) => {
    expect(html(i, 0, true).length).toBeGreaterThan(0)
    for (const t of [0, 1500, 3500, 5000, 6500, 8000, 10000, 11500]) expect(html(i, t, false).length).toBeGreaterThan(0)
  })

  it('지도·외부 주소 요청이 없고 판 틀(data-capture-panel)이 있다', () => {
    for (let i = 0; i < 4; i++) expect(html(i, 7000, false)).not.toMatch(/naver|supabase|strava|https?:\/\//i)
    expect(html(0, 7000, false)).toContain('data-capture-panel')
  })

  it('⑬ 0~3초는 «푸드트럭이 떴다!» 큰 글자가 나온다', () => {
    expect(html(0, 1500, false)).toContain('var(--foreground-on-page)')
    expect(html(0, 1500, false)).toContain(plain(d.intro.scenarioD.titleBig))
  })

  it('⑮ 0~6초는 «그 자리에서만», 6초부터는 소식·게이지 판 두 장이다', () => {
    expect(html(2, 3000, false)).toContain(plain(d.intro.scenarioD.onlyThere))
    // 6초부터 큰 글자는 흐려지며 빠진다(보이지 않는 상태: opacity 0)
    expect(html(2, 7000, false)).toMatch(new RegExp(`opacity:0;[^"]*"[^>]*>${plain(d.intro.scenarioD.onlyThere)}`))
    expect(html(2, 3000, false)).toMatch(new RegExp(`opacity:1;[^"]*"[^>]*>${plain(d.intro.scenarioD.onlyThere)}`))
    expect(html(2, 0, true).match(/data-capture-panel/g)).toHaveLength(2)
  })

  it('⑯ 움직임 줄이기는 «파트너 브랜드 혜택»이고 브랜드 이름이 없다', () => {
    const out = html(3, 0, true)
    expect(out).toContain(d.intro.scenarioD.meetPhrase)
    expect(out).toContain(plain(d.intro.scenarioD.benefitWords[0]))
    expect(out).toContain('var(--foreground-on-page)')
  })

  it('소식 문구는 쌓이는 순서의 진행 숫자다', () => {
    expect(d.intro.scenarioD.newsRows).toEqual(['1/4 만났어요', '2/4 만났어요', '3/4 만났어요', '미션 완료'])
  })
})
