/**
 * 메뉴 마디 ⑥~⑫가 캡처 이미지와 좌표를 쓰는지 (티켓 20261201_0030 C-2)
 * meta를 캡처가 모두 있는 상태로 바꿔 끼워 검사한다(캡처 파일 없이도 통과한다).
 * 실행: cd jam-web && npx vitest run src/components/intro/scenes/__tests__/menuScenes.captures.test.tsx
 */
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('../../../../../public/intro/captures/targets.meta.json', () => {
  const rect = { x: 400, y: 200, w: 200, h: 100 }
  const entry = (height: number, targets: Record<string, unknown> = {}) => ({ width: 1170, height, targets })
  const tabs = { 'badgesTab.activity': { x: 100, y: 200, w: 300, h: 100 }, 'badgesTab.collection': rect, 'badgesTab.checkin': { x: 700, y: 200, w: 300, h: 100 } }
  return {
    default: {
      version: 1,
      images: {
        today: entry(2532),
        'today-full': entry(6000),
        'badges-activity': entry(2532, tabs),
        'badges-collection': entry(2532, tabs),
        'badges-checkin': entry(2532, tabs),
        'checkin-map': entry(2532, { checkinMarker: rect }),
        'checkin-card': entry(2532),
        missions: entry(2532),
        'missions-full': entry(7000),
        'inventory-empty': entry(2532, { inventoryEmptySlot: rect }),
        'inventory-filled': entry(2532),
        profile: entry(2532, { profileTribeLine: rect }),
      },
    },
  }
})

import { captureView } from '@/lib/introCapture/captureView'
import { MENU_CAPTURE_ANCHOR, MENU_CAPTURE_ZOOM, MENU_MID_PANEL_HEIGHT, MENU_PANEL_WIDTH } from '../../introConfig'
import { MENU_SCENES } from '../menuScenes'

/** 장면 html에서 이미지 층 {id → 보이는지} */
function layers(html: string): Record<string, boolean> {
  const out: Record<string, boolean> = {}
  for (const tag of html.match(/<img[^>]*>/g) ?? []) {
    const id = tag.match(/data-capture-id="([^"]+)"/)?.[1]
    if (id) out[id] = /opacity:\s*1(?![\d.])/.test(tag)
  }
  return out
}

const render = (i: number, t = 0, reduced = true) => {
  const Scene = MENU_SCENES[i].Component
  return renderToStaticMarkup(<Scene t={t} reduced={reduced} />)
}

describe('메뉴 장면은 캡처 이미지로 판을 그린다', () => {
  it('⑥ 원경에 캡처 5장(투데이·배지·체크인·미션·인벤토리)이 놓인다', () => {
    expect(Object.keys(layers(render(0)))).toEqual(['today', 'badges-activity', 'checkin-map', 'missions', 'inventory-empty'])
  })

  it('⑦ 긴 투데이 캡처를 쓴다', () => {
    expect(layers(render(1))).toEqual({ 'today-full': true })
  })

  it('⑧ 움직임 줄이기에서 마지막 탭(체크인) 캡처로 정지한다', () => {
    expect(layers(render(2))).toEqual({ 'badges-activity': false, 'badges-collection': false, 'badges-checkin': true })
  })

  it('⑧ 점이 탭을 누를 때마다 그 탭의 캡처가 보인다', () => {
    expect(layers(render(2, 0, false))['badges-activity']).toBe(true)
    expect(layers(render(2, 800 + 1200 + 600, false))['badges-collection']).toBe(true)
    expect(layers(render(2, 800 + 2400 + 600, false))['badges-checkin']).toBe(true)
  })

  it('⑨ 움직임 줄이기에서 장소 카드 캡처로 정지하고, 누르기 전에는 지도만 보인다', () => {
    expect(layers(render(3))).toEqual({ 'checkin-map': false, 'checkin-card': true })
    expect(layers(render(3, 100, false))).toEqual({ 'checkin-map': true, 'checkin-card': false })
  })

  it('⑩ 긴 미션 목록 캡처를 쓴다', () => {
    expect(layers(render(4))).toEqual({ 'missions-full': true })
  })

  it('⑪ 움직임 줄이기에서 채워진 캡처로 정지하고, 처음에는 빈 칸 캡처가 보인다', () => {
    expect(layers(render(5))).toEqual({ 'inventory-empty': false, 'inventory-filled': true })
    expect(layers(render(5, 0, false))['inventory-empty']).toBe(true)
  })

  it('⑫ 프로필 캡처를 쓴다', () => {
    expect(layers(render(6))).toEqual({ profile: true })
  })

  it('같은 출처 정적 파일만 가리키고 지도·외부 주소가 없다', () => {
    for (let i = 0; i < MENU_SCENES.length; i++) {
      const html = render(i)
      expect(html).not.toMatch(/naver|supabase|strava|https?:\/\//i)
      for (const src of html.match(/src="([^"]+)"/g) ?? []) expect(src).toMatch(/^src="\/intro\/captures\/[a-z-]+\.webp"$/)
    }
  })

  it('⑦ 스크롤: 시작은 맨 위, 정착하면 위로 넘어가 있다', () => {
    const panelShift = (html: string) => html.slice(html.indexOf('data-capture-panel')).match(/translate\((-?[\d.]+)px, (-?[\d.]+)px\)/)
    const start = panelShift(render(1, 0, false))
    const end = panelShift(render(1, 1300, false))
    expect(Number(start?.[2])).toBe(0)
    expect(Number(end?.[2])).toBeLessThan(0)
  })

  it('⑨ 손가락 점은 마커 좌표(meta 비율)에서 계산한 자리로 간다', () => {
    const view = captureView({
      winW: MENU_PANEL_WIDTH,
      winH: MENU_MID_PANEL_HEIGHT,
      aspect: 2532 / 1170,
      zoom: MENU_CAPTURE_ZOOM,
      focus: { x: 500 / 1170, y: 250 / 2532 },
      anchor: MENU_CAPTURE_ANCHOR,
    })
    const at = view.at({ x: 500 / 1170, y: 250 / 2532 })
    const pairs = [...render(3, 1000 + 900, false).matchAll(/translate\((-?[\d.]+)px, (-?[\d.]+)px\)/g)].map((m) => [Number(m[1]), Number(m[2])])
    expect(pairs.some(([x, y]) => Math.abs(x - (at.x - 9)) < 0.01 && Math.abs(y - (at.y - 9)) < 0.01)).toBe(true)
  })
})
