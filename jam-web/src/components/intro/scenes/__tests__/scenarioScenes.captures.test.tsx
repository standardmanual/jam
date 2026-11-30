/**
 * 시나리오 D·B 마디 ⑬~⑳이 캡처 이미지와 좌표를 쓰는지 (티켓 20261201_0201 C-3)
 * meta를 캡처가 모두 있는 상태로 바꿔 끼워 검사한다(캡처 파일 없이도 통과한다).
 * 실행: cd jam-web && npx vitest run src/components/intro/scenes/__tests__/scenarioScenes.captures.test.tsx
 */
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('../../../../../public/intro/captures/targets.meta.json', () => {
  const rect = { x: 400, y: 1000, w: 200, h: 100 }
  const entry = (height: number, targets: Record<string, unknown> = {}) => ({ width: 1170, height, targets })
  const ids = [
    'today', 'mission-default', 'mission-pressed', 'sync-running', 'sync-reveal', 'poi-limited', 'poi-piece-1', 'poi-piece-2-empty', 'poi-piece-2',
    'news-1', 'news-2', 'news-3', 'news-4', 'gauge-start', 'gauge-full', 'gauge-next', 'gauge-risen',
  ]
  const images: Record<string, unknown> = {}
  for (const id of ids) images[id] = entry(2532, { todayFeedCard: rect, missionJoinButton: rect, syncButton: rect, poiPickupButton: rect, poiPieceRow: rect, chapterGauge: { x: 40, y: 400, w: 1090, h: 400 } })
  images['collection-6'] = entry(6000, { collectionGrid: rect })
  images['collection-9'] = entry(6000, { collectionGrid: rect })
  images['map-pins'] = entry(2532)
  return { default: { version: 1, images } }
})

import { captureView } from '@/lib/introCapture/captureView'
import { CAMERA, CAPTURE_MIN_TEXT_PX, CAPTURE_VIEWPORT_WIDTH, MENU_CAPTURE_ANCHOR, MENU_CAPTURE_ZOOM, MENU_MID_PANEL_HEIGHT, MENU_PANEL_WIDTH, SCENARIO_GAUGE_BOX, SCENARIO_GAUGE_WINDOW_HEIGHT, SCENARIO_GAUGE_ZOOM, STAGE_HEIGHT, STAGE_WIDTH } from '../../introConfig'
import { screenTextPx } from '@/lib/introCapture/captureView'
import { SCENARIO_B_SCENES } from '../scenarioBScenes'
import { SCENARIO_D_SCENES } from '../scenarioDScenes'

/** 장면 html에서 이미지 층 {id → 보이는지} */
function layers(html: string): Record<string, boolean> {
  const out: Record<string, boolean> = {}
  for (const tag of html.match(/<img[^>]*>/g) ?? []) {
    const id = tag.match(/data-capture-id="([^"]+)"/)?.[1]
    if (id) out[id] = /opacity:\s*1(?![\d.])/.test(tag)
  }
  return out
}
const shown = (html: string) => Object.entries(layers(html)).filter(([, v]) => v).map(([k]) => k)

const renderD = (i: number, t = 0, reduced = true) => {
  const Scene = SCENARIO_D_SCENES[i].Component
  return renderToStaticMarkup(<Scene t={t} reduced={reduced} />)
}
const renderB = (i: number, t = 0, reduced = true) => {
  const Scene = SCENARIO_B_SCENES[i].Component
  return renderToStaticMarkup(<Scene t={t} reduced={reduced} />)
}

describe('시나리오 D 장면은 캡처 이미지로 판을 그린다', () => {
  it('⑬ 움직임 줄이기는 «참가» 눌림 캡처로 정지한다', () => {
    expect(shown(renderD(0))).toEqual(['mission-pressed'])
  })

  it('⑬ 재생: 투데이 → 미션 기본 → «참가» 눌림 순서로 바뀐다', () => {
    expect(shown(renderD(0, 4000, false))).toEqual(['today'])
    expect(shown(renderD(0, 8000, false))).toEqual(['mission-default'])
    expect(shown(renderD(0, 10200, false))).toEqual(['mission-pressed'])
  })

  it('⑭ 움직임 줄이기는 획득 연출이고, 재생은 투데이 → 동기화 진행 중 → 획득 연출이다', () => {
    expect(shown(renderD(1))).toEqual(['sync-reveal'])
    expect(shown(renderD(1, 3500, false))).toEqual(['today'])
    expect(shown(renderD(1, 5000, false))).toEqual(['sync-running'])
    expect(shown(renderD(1, 7000, false))).toEqual(['sync-reveal'])
  })

  it('⑮ 움직임 줄이기는 소식 «미션 완료»(4행)와 챕터 2 게이지다', () => {
    expect(shown(renderD(2))).toEqual(['news-4', 'gauge-next'])
  })

  it('⑮ 재생: 앞 6초는 장소 카드, 소식은 1/4부터 쌓이고 게이지가 가득 → 챕터 2로 간다', () => {
    expect(shown(renderD(2, 3000, false))).toEqual(['poi-limited'])
    expect(shown(renderD(2, 6300, false))).toEqual(['news-1', 'gauge-start'])
    expect(shown(renderD(2, 6000 + 200 + 1200 * 2, false))).toEqual(['news-3', 'gauge-start'])
    expect(shown(renderD(2, 11000, false))).toEqual(['news-4', 'gauge-next'])
  })

  it('같은 출처 정적 파일만 가리키고 지도·외부 주소가 없다', () => {
    for (let i = 0; i < SCENARIO_D_SCENES.length; i++) {
      for (const html of [renderD(i), renderD(i, 7000, false)]) {
        expect(html).not.toMatch(/naver|supabase|strava|https?:\/\//i)
        for (const src of html.match(/src="([^"]+)"/g) ?? []) expect(src).toMatch(/^src="\/intro\/(captures|badges)\/[a-z0-9-]+\.webp"$/)
      }
    }
  })

  it('⑬ 손가락 점은 «참가» 버튼 좌표(meta 비율)에서 계산한 자리로 간다', () => {
    const view = captureView({ winW: MENU_PANEL_WIDTH, winH: MENU_MID_PANEL_HEIGHT, aspect: 2532 / 1170, zoom: MENU_CAPTURE_ZOOM, focus: { x: 500 / 1170, y: 1050 / 2532 }, anchor: MENU_CAPTURE_ANCHOR })
    const at = view.at({ x: 500 / 1170, y: 1050 / 2532 })
    const pairs = [...renderD(0, 9400 + 500, false).matchAll(/translate\((-?[\d.]+)px, (-?[\d.]+)px\)/g)].map((m) => [Number(m[1]), Number(m[2])])
    expect(pairs.some(([x, y]) => Math.abs(x - (at.x - 9)) < 0.01 && Math.abs(y - (at.y - 9)) < 0.01)).toBe(true)
  })
})

describe('시나리오 B 장면은 캡처 이미지로 판을 그린다', () => {
  it('⑰ 지도 캡처 자리(map-pins)가 있으면 그 이미지를 쓴다', () => {
    expect(shown(renderB(0))).toEqual(['map-pins'])
  })

  it('⑱ 움직임 줄이기는 컬렉션 6/9, 재생 앞 6초는 «서울숲 곤충식물원» 장소 카드다', () => {
    expect(shown(renderB(1))).toEqual(['collection-6'])
    expect(shown(renderB(1, 3000, false))).toEqual(['poi-piece-1'])
    expect(shown(renderB(1, 7000, false))).toEqual(['collection-6'])
  })

  it('⑲ 움직임 줄이기는 컬렉션 9/9와 게이지 상승이다', () => {
    expect(shown(renderB(2))).toEqual(['collection-9', 'gauge-risen'])
  })

  it('⑲ 재생: 조각을 내려놓기 전·후 장소 카드, 7초부터 9/9, 게이지는 처음 그대로 → 상승', () => {
    expect(shown(renderB(2, 1000, false))).toContain('poi-piece-2-empty')
    expect(shown(renderB(2, 3000, false))).toContain('poi-piece-2')
    expect(shown(renderB(2, 3000, false))).not.toContain('collection-9')
    expect(shown(renderB(2, 8000, false))).toEqual(['collection-9', 'gauge-start'])
    expect(shown(renderB(2, 11000, false))).toEqual(['collection-9', 'gauge-risen'])
  })

  it('같은 출처 정적 파일만 가리키고 지도·외부 주소가 없다', () => {
    for (let i = 0; i < SCENARIO_B_SCENES.length; i++) {
      for (const html of [renderB(i), renderB(i, 7500, false)]) {
        expect(html).not.toMatch(/naver|supabase|strava|https?:\/\//i)
        for (const src of html.match(/src="([^"]+)"/g) ?? []) expect(src).toMatch(/^src="\/intro\/(captures|badges)\/[a-z0-9-]+\.webp"$/)
      }
    }
  })
})

describe('가로 휴대폰(844×390) 글자 크기', () => {
  const stageToScreen = Math.min(844 / STAGE_WIDTH, 390 / STAGE_HEIGHT)
  const panelScale = MENU_PANEL_WIDTH / CAPTURE_VIEWPORT_WIDTH

  it('중경 판(⑬~⑲): 판 안 가장 작은 글자가 화면 기준 12px 이상이다', () => {
    expect(screenTextPx(CAPTURE_MIN_TEXT_PX, panelScale, MENU_CAPTURE_ZOOM, CAMERA.mid.scale) * stageToScreen).toBeGreaterThanOrEqual(12)
  })

  it('근경 ⑭ 동기화: 확대 없이도 12px 이상이다', () => {
    expect(screenTextPx(CAPTURE_MIN_TEXT_PX, panelScale, MENU_CAPTURE_ZOOM, CAMERA.near.scale) * stageToScreen).toBeGreaterThanOrEqual(12)
  })

  it('챕터 게이지 창(판 밖, 카메라 없음): 12px 이상이다', () => {
    const scale = SCENARIO_GAUGE_BOX.width / CAPTURE_VIEWPORT_WIDTH
    expect(screenTextPx(CAPTURE_MIN_TEXT_PX, scale, SCENARIO_GAUGE_ZOOM, 1) * stageToScreen).toBeGreaterThanOrEqual(12)
    expect(SCENARIO_GAUGE_WINDOW_HEIGHT).toBeLessThanOrEqual(STAGE_HEIGHT)
  })
})
