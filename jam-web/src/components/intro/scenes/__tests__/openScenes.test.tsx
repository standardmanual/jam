/**
 * 오픈 마디 ①② (티켓 20261201_1443). meta를 오픈 캡처가 모두 있는 상태로 바꿔 끼워 검사한다(캡처 파일 없이도 통과한다).
 * 실행: cd jam-web && npx vitest run src/components/intro/scenes/__tests__/openScenes.test.tsx
 */
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('../../../../../public/intro/captures/targets.meta.json', () => {
  const targets = { syncButton: { x: 700, y: 60, w: 300, h: 100 }, todayFeedCard: { x: 40, y: 1200, w: 1090, h: 600 } }
  const images: Record<string, unknown> = {}
  for (const id of ['today-open', 'reveal-open-1', 'reveal-open-2', 'reveal-open-3', 'reveal-open-jam']) images[id] = { width: 1170, height: 2532, targets }
  return { default: { version: 1, images } }
})

import { d } from '@/lib/i18n'
import { PHONE_HEIGHT, PHONE_TOP } from '../../introConfig'
import { OPEN_SCENES } from '../openScenes'
import { phoneLeft, phoneTextBox } from '../sceneKit'
import { plain, unwrapEmphasis } from './emphasisHelpers'

const o = d.intro.open
/** 손가락 점 묶음(TapDot)이 그려졌는지, 그리고 보이는지(opacity 1) */
const DOT = /pointer-events-none absolute left-0 top-0/
const DOT_SHOWN = /pointer-events-none absolute left-0 top-0" style="opacity:1/
const render = (t = 0, reduced = true) => {
  const Scene = OPEN_SCENES[1].Component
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

describe('OPEN_SCENES', () => {
  it('마디 2개가 7/7초(합 14초)로 오픈 챕터에 속한다', () => {
    expect(OPEN_SCENES.map((x) => x.durationMs)).toEqual([7000, 7000])
    expect(new Set(OPEN_SCENES.map((x) => x.chapterId))).toEqual(new Set(['open']))
  })

  it('② 재생 순서: 투데이 → 카드 1 → 2 → 3 → JAM 카드에서 멈춘다', () => {
    expect(shown(render(100, false))).toEqual(['today-open'])
    expect(shown(render(2500, false))).toEqual(['today-open'])
    expect(shown(render(3100, false))).toEqual(['reveal-open-1'])
    expect(shown(render(3200 + 800, false))).toEqual(['reveal-open-2'])
    expect(shown(render(3200 + 1600, false))).toEqual(['reveal-open-3'])
    expect(shown(render(3200 + 2400, false))).toEqual(['reveal-open-jam'])
    expect(shown(render(6900, false))).toEqual(['reveal-open-jam'])
  })

  it('② 움직임 줄이기는 JAM 카드만 보이고 점·물결이 없으며 오른쪽 열이 보인다', () => {
    const html = render()
    expect(shown(html)).toEqual(['reveal-open-jam'])
    expect(html).not.toMatch(DOT)
    expect(html).toContain(plain(o.receivedPhrase))
    // 모두 보이는 상태라 inert·aria-hidden 숨김이 걸린 요소가 없다(판 틀 자체의 aria-hidden은 늘 있다)
    expect(html).not.toContain('inert=""')
  })

  it('② 오른쪽 열은 «오늘 획득한 [슬롯]»이고 3.0초 전에는 읽히지 않고 탭 순서에도 없다', () => {
    const before = render(2000, false)
    expect(before).toMatch(/inert=""[^>]*aria-hidden="true"[^>]*class="flex h-full items-center"/)
    const after = render(3500, false)
    expect(after).not.toMatch(/inert=""[^>]*class="flex h-full items-center"/)
    expect(after).toContain(plain(o.receivedPhrase))
    // 폰은 왼쪽, 큰 글자는 폰 반대편(오른쪽) 열이다
    expect(after).toContain(`left:${phoneTextBox('left').left}px`)
    expect(after).toContain(`width:${phoneTextBox('left').width}px`)
    const slotImgs = after.match(/\/intro\/badges\/open-[a-z]+\.webp/g) ?? []
    expect(slotImgs).toHaveLength(3)
  })

  it('② 판이 올라오기 전(0.1초 미만)에는 inert이고 이후 풀린다', () => {
    expect(render(0, false)).toMatch(/<div inert=""[^>]*opacity:0/)
    expect(render(500, false)).not.toMatch(/<div inert=""[^>]*opacity:0/)
  })

  it('② 가짜 문구가 없고 외부 주소를 부르지 않으며 판은 캡처 이미지뿐이다', () => {
    for (const html of [render(), ...[0, 1500, 2500, 3500, 5000, 6900].map((t) => render(t, false))]) {
      expect(html).not.toMatch(/푸른 도토리|오늘 받은|한입만 연구회|오늘도 수고했어요|naver|supabase|strava|https?:\/\/|mystic/i)
      expect(html).not.toMatch(/<button|<a /)
      for (const src of html.match(/<img[^>]*src="([^"]+)"/g) ?? []) expect(src).toMatch(/src="\/intro\/(captures\/[a-z0-9-]+|badges\/open-[a-z]+)\.webp"/)
    }
  })

  it('② 점은 1.5~3.0초에만 그려지고 알약 좌표(판 좌표)에 놓인다', () => {
    expect(render(1000, false)).not.toMatch(DOT_SHOWN)
    expect(render(2000, false)).toMatch(DOT_SHOWN)
    expect(render(3100, false)).not.toMatch(DOT_SHOWN)
  })

  it('① 문구는 «하던 대로»와 «끝나면»이고 «오늘 받은»이 아니다', () => {
    const Scene = OPEN_SCENES[0].Component
    const html = unwrapEmphasis(renderToStaticMarkup(<Scene t={6000} reduced={false} />))
    expect(html).toContain(o.fixedPhrase)
    expect(html).toContain(o.afterPhrase)
    expect(html).not.toContain('오늘 받은')
  })
})

describe('오픈 ② 캡처가 없을 때', () => {
  it('항목이 없으면 글자 없는 빈 판 틀로 물러서고 이미지를 부르지 않는다', async () => {
    vi.resetModules()
    vi.doMock('../../../../../public/intro/captures/targets.meta.json', () => ({ default: { version: 1, images: {} } }))
    const { OPEN_SCENES: scenes } = await import('../openScenes')
    const Scene = scenes[1].Component
    for (const reduced of [true, false]) {
      const html = unwrapEmphasis(renderToStaticMarkup(<Scene t={4000} reduced={reduced} />))
      expect(html).toContain('data-capture-panel')
      expect(html).not.toContain('data-capture-id')
      expect(html).not.toContain('/intro/captures/')
    }
  })
})

describe('오픈 ② 폰 목업', () => {
  it('폰은 왼쪽 한 곳에 놓이고 정착하면 올라온 자리(위 여백 16)에 있다', () => {
    const html = render(4000, false)
    expect(html.match(/data-phone-mockup/g)).toHaveLength(1)
    expect(html).toContain(`left:${phoneLeft('left')}px;top:${PHONE_TOP}px;width:`)
    expect(html).toContain(`height:${PHONE_HEIGHT}px;transform:translateY(0px)`)
  })
})
