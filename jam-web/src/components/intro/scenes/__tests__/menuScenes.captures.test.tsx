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

import { PHONE_BEZEL, PHONE_SCALE, PHONE_SCREEN_HEIGHT, PHONE_SCREEN_WIDTH, PHONE_TOP } from '../../introConfig'
import { MENU_SCENES } from '../menuScenes'
import { phoneLeft } from '../sceneKit'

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

  it('⑦ 스크롤: 시작은 맨 위, 정착하면 폰 화면 안에서 위로 넘어가 아래 끝이 화면 아래에 닿는다', () => {
    const panelShift = (html: string) => html.slice(html.indexOf('data-capture-panel')).match(/translate\((-?[\d.]+)px, (-?[\d.]+)px\)/)
    const start = panelShift(render(1, 0, false))
    const end = panelShift(render(1, 1300, false))
    expect(Number(start?.[2])).toBe(0)
    // 시작·끝 모두 이미지가 화면을 가득 채운다: 이미지 높이 = 폰 화면 폭 × (6000/1170), 끝 위치 = 화면 높이 − 이미지 높이
    const imageHeight = PHONE_SCREEN_WIDTH * (6000 / 1170)
    expect(Number(end?.[2])).toBeCloseTo(PHONE_SCREEN_HEIGHT - imageHeight, 3)
  })

  it('⑨ 손가락 점은 마커 좌표(meta 비율)에서 계산한 폰 화면 위 자리로 간다', () => {
    // 폰 화면 배율(PHONE_SCALE)로 줄어든 이미지 위의 마커 자리: 이미지 비율 좌표 × 화면 크기 + 폰 위치 + 베젤
    const at = { x: phoneLeft('left') + PHONE_BEZEL + (500 / 1170) * PHONE_SCREEN_WIDTH, y: PHONE_TOP + PHONE_BEZEL + (250 / 2532) * (PHONE_SCREEN_WIDTH * (2532 / 1170)) }
    expect(PHONE_SCALE).toBeCloseTo(PHONE_SCREEN_WIDTH / 390, 6)
    const pairs = [...render(3, 1000 + 900, false).matchAll(/translate\((-?[\d.]+)px, (-?[\d.]+)px\)/g)].map((m) => [Number(m[1]), Number(m[2])])
    expect(pairs.some(([x, y]) => Math.abs(x - (at.x - 9)) < 0.01 && Math.abs(y - (at.y - 9)) < 0.01)).toBe(true)
  })

  it('⑫ 프로필: 폰 한 대 위에서 «트라이브 · 챕터 N» 줄 좌표(rect 400,200)에 점이 놓인다', () => {
    const at = { x: phoneLeft('left') + PHONE_BEZEL + (500 / 1170) * PHONE_SCREEN_WIDTH, y: PHONE_TOP + PHONE_BEZEL + (250 / 2532) * (PHONE_SCREEN_WIDTH * (2532 / 1170)) }
    const pairs = [...render(6, 3000, false).matchAll(/translate\((-?[\d.]+)px, (-?[\d.]+)px\)/g)].map((m) => [Number(m[1]), Number(m[2])])
    expect(pairs.some(([x, y]) => Math.abs(x - (at.x - 9)) < 0.01 && Math.abs(y - (at.y - 9)) < 0.01)).toBe(true)
    // 움직임 줄이기에서는 점을 그리지 않는다
    expect(render(6)).not.toMatch(/pointer-events-none absolute left-0 top-0/)
  })

  it('⑦~⑫는 폰 자리를 옮기지 않는다: 같은 마디 안에서 폰은 왼쪽 한 곳이다', () => {
    for (const i of [1, 2, 3, 4, 5, 6]) {
      const html = render(i, 3000, false)
      expect(html.match(/data-phone-mockup/g)).toHaveLength(1)
      expect(html).toContain(`left:${phoneLeft('left')}px;top:${PHONE_TOP}px`)
    }
  })
})
