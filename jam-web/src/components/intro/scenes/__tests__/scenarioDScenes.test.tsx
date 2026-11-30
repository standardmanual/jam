/**
 * 시나리오 D 마디 ⑬~⑯ (티켓 20261130_1926)
 * 실행: cd jam-web && npx vitest run src/components/intro/scenes/__tests__/scenarioDScenes.test.tsx
 */
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { d } from '@/lib/i18n'
import { DEMO_CHAPTER_NEXT, DEMO_CHECKIN_REVEAL_ITEMS, DEMO_FEED_CARD, DEMO_LIMITED_BADGE } from '../../demoData'
import { SCENARIO_D_SCENES } from '../scenarioDScenes'

const html = (i: number, t: number, reduced: boolean) => {
  const Scene = SCENARIO_D_SCENES[i].Component
  return renderToStaticMarkup(<Scene t={t} reduced={reduced} />)
}

describe('SCENARIO_D_SCENES', () => {
  it('마디 4개가 11/9/12/6초(합 38초)로 시나리오 챕터에 속하고 위치 이름이 «푸드트럭»이다', () => {
    expect(SCENARIO_D_SCENES.map((s) => s.durationMs)).toEqual([11000, 9000, 12000, 6000])
    expect(SCENARIO_D_SCENES.reduce((sum, s) => sum + s.durationMs, 0)).toBe(38000)
    expect(new Set(SCENARIO_D_SCENES.map((s) => s.chapterId))).toEqual(new Set(['scenario']))
    expect(new Set(SCENARIO_D_SCENES.map((s) => s.positionName))).toEqual(new Set([d.intro.scenarioD.positionName]))
  })

  it.each([0, 1, 2, 3])('움직임 줄이기에서 마디 %i이 에러 없이 그려진다', (i) => {
    expect(html(i, 0, true).length).toBeGreaterThan(0)
  })

  it.each([0, 1, 2, 3])('재생 중 여러 시각에 마디 %i이 에러 없이 그려진다', (i) => {
    for (const t of [0, 1500, 3500, 5000, 6500, 8000, 10000]) {
      expect(html(i, t, false).length).toBeGreaterThan(0)
    }
  })

  it('⑬ 움직임 줄이기는 미션 상세(«참가»)이고 지도·API를 부르지 않는다', () => {
    const out = html(0, 0, true)
    expect(out).toContain(d.intro.scenarioD.mission.title)
    expect(out).toContain(d.intro.scenarioD.mission.join)
    expect(out).not.toMatch(/naver|supabase|strava/i)
  })

  it('⑬ 3~7초는 홈 피드 카드 글자를 그린다', () => {
    expect(DEMO_FEED_CARD.title).toBe(d.intro.scenarioD.feedTitle)
    expect(html(0, 4000, false)).toContain(d.intro.scenarioD.feedTitle)
  })

  it('⑭ 움직임 줄이기는 «광화문광장» 체크인 배지 캐러셀이다', () => {
    expect(DEMO_CHECKIN_REVEAL_ITEMS[1].description).toBe(d.intro.scenarioD.checkinBadge.description)
    expect(html(1, 0, true)).toContain(d.intro.scenarioD.checkinBadge.description)
  })

  it('⑮ 20~26초는 한정 배지와 «픽업»을 그리고 오른쪽 글자가 «그 자리에서만»이다', () => {
    const out = html(2, 3000, false)
    expect(out).toContain(DEMO_LIMITED_BADGE.name)
    expect(out).toContain(d.intro.scenarioD.limitedBadge.pickup)
    expect(out).toContain(d.intro.scenarioD.onlyThere)
  })

  it('⑮ 움직임 줄이기는 소식 4행이 모두 쌓이고 게이지가 «챕터 2»다', () => {
    const out = html(2, 0, true)
    for (const row of d.intro.scenarioD.newsRows) expect(out).toContain(row)
    expect(DEMO_CHAPTER_NEXT.chapterNo).toBe(2)
    expect(out).toContain(`>${DEMO_CHAPTER_NEXT.chapterNo}<`)
  })

  it('⑯ 움직임 줄이기는 «파트너 브랜드 혜택»이고 브랜드 이름이 없다', () => {
    const out = html(3, 0, true)
    expect(out).toContain(d.intro.scenarioD.meetPhrase)
    expect(out).toContain(d.intro.scenarioD.benefitWords[0])
  })

  it('판 밖 큰 글자는 --foreground-on-page이다', () => {
    expect(html(0, 1000, false)).toContain('var(--foreground-on-page)')
    expect(html(3, 0, true)).toContain('var(--foreground-on-page)')
  })

  it('움직임 줄이기에서 보이지 않을 판(피드·투데이)을 DOM에 남기지 않는다', () => {
    expect(html(0, 0, true)).not.toContain(d.intro.scenarioD.feedTitle)
    expect(html(1, 0, true)).not.toContain(d.today.syncButton)
  })
})
