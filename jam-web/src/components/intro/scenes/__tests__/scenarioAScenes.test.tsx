/**
 * 시나리오 A 마디 ㉕~㉘ (티켓 20261201_1256). meta를 A 캡처가 모두 있는 상태로 바꿔 끼워 검사한다(캡처 파일 없이도 통과한다).
 * 실행: cd jam-web && npx vitest run src/components/intro/scenes/__tests__/scenarioAScenes.test.tsx
 */
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('../../../../../public/intro/captures/targets.meta.json', () => {
  const rect = { x: 400, y: 1000, w: 200, h: 100 }
  const targets = { missionJoinButton: rect, poiPickupButton: rect, poiPieceRow: rect, poiSerial: { x: 300, y: 700, w: 500, h: 140 }, poiSheetButton: { x: 60, y: 2200, w: 1050, h: 150 }, poiDropCandidate: rect, newsTopRow: { x: 40, y: 330, w: 1090, h: 200 } }
  const ids = ['relay-mission-default', 'relay-mission-pressed', 'relay-poi-namsan-empty', 'relay-poi-namsan', 'relay-pickup-sheet', 'relay-poi-bukak-empty', 'relay-drop-sheet', 'relay-poi-bukak-mine', 'relay-news']
  const images: Record<string, unknown> = {}
  for (const id of ids) images[id] = { width: 1170, height: 2532, targets }
  return { default: { version: 1, images } }
})

import { d } from '@/lib/i18n'
import { screenTextPx } from '@/lib/introCapture/captureView'
import { CAMERA, CAPTURE_MIN_TEXT_PX, CAPTURE_VIEWPORT_WIDTH, MENU_CAPTURE_ZOOM, MENU_PANEL_WIDTH, SCENARIO_A_NEWS_ZOOM, STAGE_HEIGHT, STAGE_WIDTH } from '../../introConfig'
import { SCENARIO_A_SCENES } from '../scenarioAScenes'
import { SCENARIO_B_SCENES } from '../scenarioBScenes'
import { SCENARIO_C_SCENES } from '../scenarioCScenes'
import { SCENARIO_D_SCENES } from '../scenarioDScenes'

const s = d.intro.scenarioA
const render = (i: number, t = 0, reduced = true) => {
  const Scene = SCENARIO_A_SCENES[i].Component
  return renderToStaticMarkup(<Scene t={t} reduced={reduced} />)
}
function shown(html: string): string[] {
  const out: string[] = []
  for (const tag of html.match(/<img[^>]*>/g) ?? []) {
    const id = tag.match(/data-capture-id="([^"]+)"/)?.[1]
    if (id && /opacity:\s*1(?![\d.])/.test(tag)) out.push(id)
  }
  return out
}
/** 보이는 손가락 점의 개수: 점 묶음 span이 opacity:1이다 */
const dotCount = (html: string) => (html.match(/pointer-events-none absolute left-0 top-0" style="opacity:1/g) ?? []).length

describe('SCENARIO_A_SCENES', () => {
  it('마디 4개가 8/12/10/8초(합 38초)로 시나리오 챕터에 속하고 위치 이름이 «이어달리기»다', () => {
    expect(SCENARIO_A_SCENES.map((x) => x.durationMs)).toEqual([8000, 12000, 10000, 8000])
    expect(SCENARIO_A_SCENES.reduce((sum, x) => sum + x.durationMs, 0)).toBe(38000)
    expect(new Set(SCENARIO_A_SCENES.map((x) => x.chapterId))).toEqual(new Set(['scenario']))
    expect(new Set(SCENARIO_A_SCENES.map((x) => x.positionName))).toEqual(new Set(['이어달리기']))
    expect(new Set(SCENARIO_A_SCENES.map((x) => x.id)).size).toBe(4)
  })

  it('앞 시나리오의 위치 표시는 그대로다', () => {
    expect(SCENARIO_D_SCENES[0].positionName).toBe(d.intro.scenarioD.positionName)
    expect(SCENARIO_B_SCENES[0].positionName).toBe(d.intro.scenarioB.positionName)
    expect(SCENARIO_C_SCENES[0].positionName).toBe(d.intro.scenarioC.positionName)
  })

  it.each([0, 1, 2, 3])('여러 시각·움직임 줄이기에서 마디 %i이 에러 없이 그려지고 외부 주소·Mystic이 없다', (i) => {
    for (const html of [render(i), ...[0, 500, 1500, 3000, 5000, 6500, 8000, 9000, 11500].map((t) => render(i, t, false))]) {
      expect(html.length).toBeGreaterThan(0)
      expect(html).not.toMatch(/naver|supabase|strava|https?:\/\/|mystic/i)
      for (const src of html.match(/src="([^"]+)"/g) ?? []) expect(src).toMatch(/^src="\/intro\/captures\/[a-z0-9-]+\.webp"$/)
    }
  })

  it('㉕ 움직임 줄이기는 «참가» 눌림 미션 상세와 큰 글자 «함께 잇는 달리기»이고 점이 없다', () => {
    expect(shown(render(0))).toEqual(['relay-mission-pressed'])
    expect(render(0)).toContain(s.openWords[1])
    expect(render(0)).not.toMatch(/border-radius:50%|jam-blue/)
  })

  it('㉕ 재생: 0~4초 큰 글자 «혼자 이기는 달리기 말고,» → «함께 잇는 달리기»가 왼쪽에, 4초부터 미션 상세, 점이 «참가»를 누르면 눌림 캡처로 바뀐다', () => {
    expect(render(0, 1000, false)).toContain(s.openWords[0])
    expect(render(0, 1000, false)).toContain('left:48px')
    expect(shown(render(0, 4500, false))).toEqual(['relay-mission-default'])
    expect(shown(render(0, 6500, false))).toEqual(['relay-mission-pressed'])
  })

  it('㉖ 움직임 줄이기는 드랍 뒤 내 아이템이 놓인 «북악산» 카드이고 큰 글자 «내가 달린 만큼 더 멀리»가 있다', () => {
    expect(shown(render(1))).toContain('relay-poi-bukak-mine')
    expect(shown(render(1))).not.toContain('relay-drop-sheet')
    expect(render(1)).toContain(s.farPhrase)
    expect(render(1)).not.toContain('<svg')
  })

  it('㉖ 재생: 빈 카드 → «박민준»이 드랍한 카드 → 픽업 시트 → 빈 카드 → 북악산 빈 카드 → 드랍 시트 → 내 아이템 카드 순서다', () => {
    const at = (t: number) => shown(render(1, t, false))
    expect(at(200)).toContain('relay-poi-namsan-empty')
    expect(at(2200)).toContain('relay-poi-namsan')
    expect(at(4000)).toContain('relay-pickup-sheet')
    expect(at(5500)).toContain('relay-poi-namsan-empty')
    expect(at(7000)).toContain('relay-poi-bukak-empty')
    expect(at(8000)).toContain('relay-drop-sheet')
    expect(at(10000)).toContain('relay-poi-bukak-mine')
  })

  it('㉖ 이름표 «박민준»은 카드 위에 나타났다 사라지고 판 폭이 0이 되지 않게 첫 카드가 흐름 안에 있다', () => {
    expect(render(1, 1200, false)).toContain(s.people.dropper)
    expect(render(1, 4000, false)).not.toContain(s.people.dropper)
    const html = render(1, 7000, false)
    // 둘째 카드만 absolute: 흐름 안 감싸개(<div>)에 첫 판이, absolute 감싸개에 둘째 판이 든다
    const absolutes = html.match(/position:absolute;left:760px;top:0;width:100%/g) ?? []
    expect(absolutes).toHaveLength(1)
  })

  it('㉖ 큰 글자는 2초 뒤에 나오지 않고 7.4초부터 나온다', () => {
    const visible = new RegExp(`opacity:1;[^"]*">${s.farPhrase}`)
    expect(render(1, 3000, false)).not.toMatch(visible)
    expect(render(1, 8000, false)).toMatch(visible)
  })

  it('㉗ 움직임 줄이기는 소식이고 점·이름표가 없다. 재생은 카드 → 소(노랑)가 픽업 → 빈 카드 → 소식이다', () => {
    expect(shown(render(2))).toEqual(['relay-news'])
    expect(render(2)).not.toContain('<svg')
    const at = (t: number) => shown(render(2, t, false))
    expect(at(300)).toEqual(['relay-poi-bukak-mine'])
    expect(at(4500)).toEqual(['relay-poi-bukak-empty'])
    expect(at(6500)).toEqual(['relay-news'])
    expect(render(2, 1500, false)).toContain(s.people.picker)
    expect(render(2, 1500, false)).toContain('var(--jam-yellow)')
    expect(render(1, 1200, false)).toContain('var(--jam-purple)')
  })

  it('㉘ 큰 글자 네 단계가 바뀌고 움직임 줄이기는 마지막 문구이며 판이 없다', () => {
    const out = render(3)
    expect(out).toContain(s.closingWords[3])
    expect(shown(out)).toEqual([])
    expect(render(3, 1000, false)).toContain(s.closingWords[0])
    expect(s.closingWords).toEqual(['가장 길게 이어진 이어달리기의 주자 모두에게', '파트너 브랜드 혜택', '그중 몇 명은,', '브랜드 앰버서더로.'])
    expect(render(3, 1000, false)).toContain('left:48px')
  })

  it('점은 누름이 있는 곳에만 있다: ㉕ 참가, ㉖ 픽업·드랍 선택, ㉗ 소의 픽업. ㉘에는 없다', () => {
    expect(dotCount(render(0, 5800, false))).toBeGreaterThan(0)
    expect(dotCount(render(0, 1000, false))).toBe(0)
    expect(dotCount(render(3, 5000, false))).toBe(0)
  })

  it('고정 용어: 받다·줍다를 쓰지 않는다', () => {
    for (const text of [...s.openWords, ...s.closingWords, s.farPhrase, s.missionTitle]) expect(text).not.toMatch(/받|줍/)
  })
})

describe('가로 휴대폰(844×390) 크기', () => {
  const stageToScreen = Math.min(844 / STAGE_WIDTH, 390 / STAGE_HEIGHT)
  const panelScale = MENU_PANEL_WIDTH / CAPTURE_VIEWPORT_WIDTH
  it('㉕·㉖ 미션·장소 카드·시트: 가장 작은 글자(12px)가 화면 기준 12px 이상이다', () => {
    expect(screenTextPx(CAPTURE_MIN_TEXT_PX, panelScale, MENU_CAPTURE_ZOOM, CAMERA.mid.scale) * stageToScreen).toBeGreaterThanOrEqual(12)
  })
  it('㉗ 소식: 줄 글자(12px)가 화면 기준 12px 이상이다', () => {
    expect(screenTextPx(CAPTURE_MIN_TEXT_PX, panelScale, SCENARIO_A_NEWS_ZOOM, CAMERA.mid.scale) * stageToScreen).toBeGreaterThanOrEqual(12)
  })
  it('손가락 점이 누르는 실제 단추(높이 약 50px)가 화면 기준 44px 이상으로 보인다', () => {
    expect(screenTextPx(50, panelScale, MENU_CAPTURE_ZOOM, CAMERA.mid.scale) * stageToScreen).toBeGreaterThanOrEqual(44)
  })
})
