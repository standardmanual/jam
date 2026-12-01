/**
 * 시나리오 C 마디 ㉑~㉔ (티켓 20261201_1042). meta를 C 캡처가 모두 있는 상태로 바꿔 끼워 검사한다(캡처 파일 없이도 통과한다).
 * 실행: cd jam-web && npx vitest run src/components/intro/scenes/__tests__/scenarioCScenes.test.tsx
 */
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('../../../../../public/intro/captures/targets.meta.json', () => {
  const rect = { x: 400, y: 1000, w: 200, h: 100 }
  const targets = { combineRecipeRow: { x: 40, y: 400, w: 1090, h: 300 }, combineSlotGrid: { x: 40, y: 800, w: 1090, h: 900 }, mixButton: { x: 100, y: 1900, w: 970, h: 144 }, syncButton: { x: 700, y: 60, w: 300, h: 100 }, poiPickupButton: rect, poiPieceRow: rect }
  const ids = ['combine-0', 'combine-1', 'combine-3', 'combine-5', 'combine-result', 'sync-pill', 'sync-reveal-usb', 'poi-hapjeong', 'poi-hongdae']
  const images: Record<string, unknown> = {}
  for (const id of ids) images[id] = { width: 1170, height: 2532, targets }
  return { default: { version: 1, images } }
})

import { d } from '@/lib/i18n'
import { PHONE_PAN_STEP } from '../../introConfig'
import { phoneLeft } from '../sceneKit'
import { SCENARIO_B_SCENES } from '../scenarioBScenes'
import { SCENARIO_C_SCENES } from '../scenarioCScenes'
import { SCENARIO_D_SCENES } from '../scenarioDScenes'
import { plain, unwrapEmphasis } from './emphasisHelpers'

const s = d.intro.scenarioC
const render = (i: number, t = 0, reduced = true) => {
  const Scene = SCENARIO_C_SCENES[i].Component
  return unwrapEmphasis(renderToStaticMarkup(<Scene t={t} reduced={reduced} />))
}
function shown(html: string): string[] {
  const out: string[] = []
  for (const tag of html.match(/<img[^>]*>/g) ?? []) {
    const id = tag.match(/data-capture-id="([^"]+)"/)?.[1]
    if (id && /opacity:\s*1(?![\d.])/.test(tag)) out.push(id)
  }
  return out
}

describe('SCENARIO_C_SCENES', () => {
  it('마디 4개가 9/12/12/5초(합 38초)로 시나리오 챕터에 속하고 위치 이름이 «레시피»다', () => {
    expect(SCENARIO_C_SCENES.map((x) => x.durationMs)).toEqual([9000, 12000, 12000, 5000])
    expect(SCENARIO_C_SCENES.reduce((sum, x) => sum + x.durationMs, 0)).toBe(38000)
    expect(new Set(SCENARIO_C_SCENES.map((x) => x.chapterId))).toEqual(new Set(['scenario']))
    expect(new Set(SCENARIO_C_SCENES.map((x) => x.positionName))).toEqual(new Set(['레시피']))
    expect(new Set(SCENARIO_C_SCENES.map((x) => x.id)).size).toBe(4)
  })

  it('시나리오 D·B의 위치 표시는 그대로다', () => {
    expect(SCENARIO_D_SCENES[0].positionName).toBe(d.intro.scenarioD.positionName)
    expect(SCENARIO_B_SCENES[0].positionName).toBe(d.intro.scenarioB.positionName)
  })

  it.each([0, 1, 2, 3])('여러 시각·움직임 줄이기에서 마디 %i이 에러 없이 그려지고 외부 주소·Mystic이 없다', (i) => {
    for (const html of [render(i), ...[0, 500, 1500, 3000, 5000, 6500, 8000, 10000, 11500].map((t) => render(i, t, false))]) {
      expect(html.length).toBeGreaterThan(0)
      expect(html).not.toMatch(/naver|supabase|strava|https?:\/\/|mystic/i)
      for (const src of html.match(/src="([^"]+)"/g) ?? []) expect(src).toMatch(/^src="\/intro\/captures\/[a-z0-9-]+\.webp"$/)
    }
  })

  it('㉑ 움직임 줄이기는 재료 0칸 믹스 화면과 큰 글자이고, 재생 0~3.6초는 큰 글자가 보이고 그 뒤에는 없다', () => {
    expect(shown(render(0))).toEqual(['combine-0'])
    expect(render(0)).toContain(plain(s.gatherPhrase))
    const visible = new RegExp(`opacity:1;[^"]*">${plain(s.gatherPhrase)}`)
    expect(render(0, 2000, false)).toMatch(visible)
    expect(render(0, 5000, false)).not.toMatch(visible)
  })

  it('㉒ 움직임 줄이기는 «홍대입구역» 장소 카드이고 점이 없다. 재생은 동기화 알약 → 획득 연출 → 합정역 → 홍대입구역 순이다', () => {
    expect(shown(render(1))).toContain('poi-hongdae')
    expect(render(1)).not.toMatch(/jam-blue|border-radius:50%/)
    expect(shown(render(1, 1000, false))).toEqual(['sync-pill'])
    expect(shown(render(1, 3200, false))).toEqual(['sync-reveal-usb'])
    expect(shown(render(1, 6000, false))).toContain('poi-hapjeong')
  })

  it('㉒ 큰 글자: 0~3.6초 «하나는 동기화로», 4.6초부터 «나머지는 장소에서»', () => {
    expect(render(1, 1500, false)).toContain(plain(s.syncPhrase))
    expect(render(1, 6000, false)).toContain(plain(s.placePhrase))
  })

  it('㉓ 재생: 1칸 → 3칸 → 5칸 → 결과 순서로 한 장씩 보이고, 움직임 줄이기는 결과다. 판 밖 큰 글자가 없다', () => {
    expect(shown(render(2, 1000, false))).toEqual(['combine-1'])
    expect(shown(render(2, 3000, false))).toEqual(['combine-3'])
    expect(shown(render(2, 5000, false))).toEqual(['combine-5'])
    expect(shown(render(2, 9000, false))).toEqual(['combine-result'])
    expect(shown(render(2))).toEqual(['combine-result'])
    for (const text of [s.gatherPhrase, s.syncPhrase, s.placePhrase, s.completePhrase]) expect(render(2, 5000, false)).not.toContain(text)
  })

  it('㉔ 움직임 줄이기는 마지막 문구이고, 가운데 정렬은 이 마디만 쓴다', () => {
    const out = render(3)
    expect(out).toContain(s.completePhrase)
    expect(out).toContain(plain(s.benefitWords[0]))
    expect(out).toContain('text-align:center')
    for (let i = 0; i < 3; i++) expect(render(i)).not.toContain('text-align:center')
  })
})

describe('폰 목업 배치', () => {
  it('㉑은 폰이 오른쪽, ㉒㉓은 폰이 왼쪽이고 마디 안에서 자리를 옮기지 않는다', () => {
    expect(render(0, 2000, false)).toContain(`left:${phoneLeft('right')}px`)
    expect(render(1, 2000, false)).toContain(`left:${phoneLeft('left')}px`)
    expect(render(2, 6000, false)).toContain(`left:${phoneLeft('left')}px`)
    expect(render(0, 2000, false).match(/data-phone-mockup/g)).toHaveLength(1)
    expect(render(2, 6000, false).match(/data-phone-mockup/g)).toHaveLength(1)
  })

  it('㉒ 장소 카드 폰 두 대가 통째로 옆으로 넘어간다: 패닝 전 0, 패닝 뒤 한 칸 왼쪽', () => {
    expect(render(1, 6000, false).match(/data-phone-mockup/g)).toHaveLength(2)
    expect(render(1, 6000, false)).toContain('transform:translateX(0px)')
    expect(render(1, 9000, false)).toContain(`transform:translateX(${-PHONE_PAN_STEP}px)`)
    expect(render(1)).toContain(`transform:translateX(${-PHONE_PAN_STEP}px)`)
  })
})
