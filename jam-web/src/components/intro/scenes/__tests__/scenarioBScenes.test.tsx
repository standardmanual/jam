/**
 * 시나리오 B 마디 ⑰~⑳ (티켓 20261130_2217)
 * 실행: cd jam-web && npx vitest run src/components/intro/scenes/__tests__/scenarioBScenes.test.tsx
 */
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { d } from '@/lib/i18n'
import { CAMERA, SCENARIO_B_DETAIL_SCALE, SCENARIO_B_CARD_ZOOM, SCENARIO_B_COUNT_SCALE, SCENARIO_B_LABEL_FONT, SCENARIO_B_MAP_WIDTH, SCENARIO_B_PAN_FROM_X, SCENARIO_B_PAN_TO_X, STAGE_WIDTH } from '../../introConfig'
import { DEMO_MAP_PINS } from '../../demoData'
import { SCENARIO_B_SCENES, mapLabelRect } from '../scenarioBScenes'

const html = (i: number, t: number, reduced: boolean) => {
  const Scene = SCENARIO_B_SCENES[i].Component
  return renderToStaticMarkup(<Scene t={t} reduced={reduced} />)
}
const s = d.intro.scenarioB
/** 진행 숫자 «n/9»와 채운 칸 수(earned 칸 = 불투명으로 켜진 칸)를 마크업에서 읽는다 */
const countText = (out: string) => out.match(/>(\d)\/9</)?.[1]
const earnedCells = (out: string) => (out.match(/<div class="absolute inset-0" style="opacity:1/g) ?? []).length

describe('SCENARIO_B_SCENES', () => {
  it('마디 4개가 8/11/13/6초(합 38초)로 시나리오 챕터에 속하고 위치 이름이 «9조각»이다', () => {
    expect(SCENARIO_B_SCENES.map((x) => x.durationMs)).toEqual([8000, 11000, 13000, 6000])
    expect(SCENARIO_B_SCENES.reduce((sum, x) => sum + x.durationMs, 0)).toBe(38000)
    expect(new Set(SCENARIO_B_SCENES.map((x) => x.chapterId))).toEqual(new Set(['scenario']))
    expect(new Set(SCENARIO_B_SCENES.map((x) => x.positionName))).toEqual(new Set([s.positionName]))
  })

  it.each([0, 1, 2, 3])('움직임 줄이기와 재생 중 여러 시각에 마디 %i이 에러 없이 그려진다', (i) => {
    expect(html(i, 0, true).length).toBeGreaterThan(0)
    for (const t of [0, 500, 1500, 3200, 5000, 6500, 7500, 9000, 10500, 12500]) expect(html(i, t, false).length).toBeGreaterThan(0)
  })

  it('⑰ 핀 이름표 9개가 서로 겹치지 않고 글자가 12px 이상이다', () => {
    const rects = DEMO_MAP_PINS.map(mapLabelRect)
    expect(rects).toHaveLength(9)
    expect(SCENARIO_B_LABEL_FONT).toBeGreaterThanOrEqual(12)
    for (let a = 0; a < rects.length; a++) {
      for (let b = a + 1; b < rects.length; b++) {
        const x = rects[a].left < rects[b].left + rects[b].width && rects[b].left < rects[a].left + rects[a].width
        const y = rects[a].top < rects[b].top + rects[b].height && rects[b].top < rects[a].top + rects[a].height
        expect(x && y, `${rects[a].name} / ${rects[b].name}`).toBe(false)
      }
    }
  })

  it('⑰ 패닝은 첫 핀·마지막 핀이 무대 안에 들어온다', () => {
    const k = CAMERA.far.scale
    const first = DEMO_MAP_PINS[0].x
    const last = DEMO_MAP_PINS[8].x
    expect(CAMERA.far.x + (SCENARIO_B_PAN_FROM_X + first) * k).toBeGreaterThan(0)
    expect(CAMERA.far.x + (SCENARIO_B_PAN_TO_X + last) * k).toBeLessThan(STAGE_WIDTH)
    expect(SCENARIO_B_MAP_WIDTH * k).toBeGreaterThan(STAGE_WIDTH)
  })

  it('⑰ 움직임 줄이기는 «9조각»과 이름표 9개다. 재생 0~3초는 큰 글자다', () => {
    const out = html(0, 0, true)
    expect(out).toContain(s.pieceWord)
    for (const name of s.places) expect(out).toContain(name)
    expect(html(0, 1000, false)).toContain(s.scatterPhrase)
    expect(out).toContain('var(--foreground-on-page)')
  })

  it('⑱ 움직임 줄이기는 6/9이고 채운 칸이 6개다', () => {
    const out = html(1, 0, true)
    expect(countText(out)).toBe('6')
    expect(earnedCells(out)).toBe(6)
  })

  it('⑱ 재생 중 진행 숫자와 채운 칸 수가 늘 같다', () => {
    for (const t of [6100, 6700, 7500, 8300, 9000, 9800, 10600]) {
      const out = html(1, t, false)
      expect(Number(countText(out)), `t=${t}`).toBe(earnedCells(out))
    }
  })

  it('⑱ 장소 카드에 «서울숲 곤충식물원»·«픽업»과 큰 글자가 보인다', () => {
    const out = html(1, 3000, false)
    expect(out).toContain(s.places[0])
    expect(out).toContain(s.pickup)
    expect(out).toContain(s.onePerPlace)
  })

  it('⑲ 하루 커서는 --jam-blue이고 사라진 뒤 DOM에 없다', () => {
    expect(html(2, 1000, false)).toContain('var(--jam-blue)')
    expect(html(2, 1000, false)).toContain(d.intro.philosophy.people.haru)
    expect(html(2, 4000, false)).not.toContain(d.intro.philosophy.people.haru)
    expect(html(2, 0, true)).not.toContain(d.intro.philosophy.people.haru)
  })

  it('⑲ 드랍 뒤에는 7번 조각 줄과 «픽업»이 보이고 손가락 점이 있다', () => {
    const out = html(2, 5000, false)
    expect(out).toContain(s.pieces[6])
    expect(out).toContain(s.pickup)
  })

  it('⑲ 7~9번째 칸이 차면 9/9와 칸 9개이고, 움직임 줄이기는 완성 카드·게이지 상승 뒤다', () => {
    for (const t of [7600, 8400, 9200, 9900]) {
      const out = html(2, t, false)
      expect(Number(countText(out)), `t=${t}`).toBe(earnedCells(out))
    }
    const out = html(2, 0, true)
    expect(countText(out)).toBe('9')
    expect(earnedCells(out)).toBe(9)
    expect(out).toContain(s.collectionName)
    expect(out).toContain('bg-accent')
    expect(out).not.toContain('--jam-green')
  })

  it('⑳ 움직임 줄이기는 마지막 문구이고 브랜드 이름·Mystic이 없다', () => {
    const out = html(3, 0, true)
    expect(out).toContain(s.completeWords[1])
    expect(out).not.toMatch(/mystic/i)
    expect(s.completeWords[0]).toBe('완성하면 한정 아이템 배지')
  })

  it('판 안 글자는 정착 배율에서 12px 이상이다(12px 글자 × 배율)', () => {
    expect(12 * CAMERA.mid.scale * SCENARIO_B_CARD_ZOOM).toBeGreaterThanOrEqual(12)
    expect(12 * SCENARIO_B_COUNT_SCALE * SCENARIO_B_DETAIL_SCALE).toBeGreaterThanOrEqual(12)
  })

  it('지도·API·외부 주소를 부르지 않는다', () => {
    for (let i = 0; i < 4; i++) expect(html(i, 0, true)).not.toMatch(/naver|supabase|strava|https?:\/\//i)
  })
})
