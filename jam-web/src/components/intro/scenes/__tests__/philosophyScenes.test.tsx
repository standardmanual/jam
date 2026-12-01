/**
 * 철학 마디 ③④⑤ (티켓 20261201_1446). meta를 철학 캡처가 모두 있는 상태로 바꿔 끼워 검사한다(캡처 파일 없이도 통과한다).
 * 실행: cd jam-web && npx vitest run src/components/intro/scenes/__tests__/philosophyScenes.test.tsx
 */
import fs from 'node:fs'
import path from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('../../../../../public/intro/captures/targets.meta.json', () => {
  const images: Record<string, unknown> = {
    'today-strava': { width: 1170, height: 2532, targets: { todayStatusLeft: { x: 48, y: 760, w: 513, h: 276 } } },
    'feed-friends': {
      width: 1170,
      height: 2532,
      targets: { feedList: { x: 48, y: 560, w: 1074, h: 1100 }, feedRow1: { x: 48, y: 560, w: 1074, h: 260 }, feedRow3: { x: 48, y: 1100, w: 1074, h: 260 } },
    },
  }
  for (let n = 0; n <= 5; n++) images[`tribe-pick-${n}`] = { width: 1170, height: 2532, targets: { tribeList: { x: 72, y: 900, w: 1026, h: 1200 } } }
  return { default: { version: 1, images } }
})

import { d } from '@/lib/i18n'
import { targetRect } from '@/lib/introCapture/captureMeta'
import { captureView, screenTextPx } from '@/lib/introCapture/captureView'
import {
  CAMERA,
  CAPTURE_MIN_TEXT_PX,
  CAPTURE_VIEWPORT_WIDTH,
  ENTER_MS,
  MENU_MID_PANEL_HEIGHT,
  MENU_PANEL_WIDTH,
  PHILOSOPHY_FEED_ANCHOR,
  PHILOSOPHY_FEED_ZOOM,
  PHILOSOPHY_TODAY_WINDOW,
  PHILOSOPHY_TODAY_ZOOM,
  PHILOSOPHY_TRIBE_WIDTH,
  STAGE_HEIGHT,
  STAGE_WIDTH,
} from '../../introConfig'
import { PHILOSOPHY_SCENES, S3_RECEDED, S5_PICK_AT, S5_PICK_STEP_MS, tribePickIndex } from '../philosophyScenes'

const p = d.intro.philosophy
const render = (i: number, t = 0, reduced = true) => {
  const Scene = PHILOSOPHY_SCENES[i].Component
  return renderToStaticMarkup(<Scene t={t} reduced={reduced} />)
}
/** 보이는(opacity 1) 캡처 이미지 id 목록 */
function shown(html: string): string[] {
  const out: string[] = []
  for (const tag of html.match(/<img[^>]*>/g) ?? []) {
    const id = tag.match(/data-capture-id="([^"]+)"/)?.[1]
    if (id && /opacity:\s*1(?![\d.])/.test(tag)) out.push(id)
  }
  return out
}
/** 이름표 커서 묶음의 변환(translate) 값. 커서는 화살표 svg를 가진 absolute 묶음이다 */
function cursors(html: string) {
  return [...html.matchAll(/<div (inert="" )?class="absolute left-0 top-0 pointer-events-none" style="transform:translate\(([\d.-]+)px, ([\d.-]+)px\)/g)].map((m) => ({
    inert: Boolean(m[1]),
    x: Number(m[2]),
    y: Number(m[3]),
  }))
}
const TIMES = [0, 50, 100, 500, 1000, 1500, 2000, 3000, 4000, 4700, 5000]

describe('PHILOSOPHY_SCENES', () => {
  it('마디 3개가 5초씩(합 15초)이고 철학 챕터에 속한다', () => {
    expect(PHILOSOPHY_SCENES.map((x) => x.durationMs)).toEqual([5000, 5000, 5000])
    expect(new Set(PHILOSOPHY_SCENES.map((x) => x.chapterId))).toEqual(new Set(['philosophy']))
    expect(new Set(PHILOSOPHY_SCENES.map((x) => x.id)).size).toBe(3)
  })

  it.each([0, 1, 2])('여러 시각·움직임 줄이기에서 마디 %i이 에러 없이 그려지고 판은 같은 출처 캡처 이미지뿐이다', (i) => {
    for (const html of [render(i), ...TIMES.map((t) => render(i, t, false))]) {
      expect(html.length).toBeGreaterThan(0)
      expect(html).not.toMatch(/naver|supabase|https?:\/\/|mystic|받|줍/i)
      expect(html).not.toMatch(/Strava를 연결해 주세요|연결하기|<button|<a /)
      for (const src of html.match(/<img[^>]*src="([^"]+)"/g) ?? []) expect(src).toMatch(/src="\/intro\/captures\/[a-z0-9-]+\.webp"/)
    }
  })

  it('판 틀 폭이 0이 되지 않는다: 판 틀(width 100%)은 폭이 정해진 감싸개 안에 있다', () => {
    const { width } = PHILOSOPHY_TODAY_WINDOW
    expect(render(0)).toContain(`width:${width}px;height:${PHILOSOPHY_TODAY_WINDOW.height}px`)
    expect(render(2)).toContain(`width:${PHILOSOPHY_TRIBE_WIDTH}px;margin-left:${MENU_PANEL_WIDTH - PHILOSOPHY_TRIBE_WIDTH}px`)
    // ④ 판은 카메라 자식(폭 var(--app-max-width))의 흐름 안에 있다
    expect(render(1)).toContain('data-capture-panel')
  })
})

describe('③ 실제 투데이가 흐려지며 물러나고 글자가 바뀐다', () => {
  it('움직임 줄이기는 물러난 투데이와 «필요 없어요»만 있고 «새 운동 습관은»은 숨어 있다', () => {
    const html = render(0)
    expect(shown(html)).toEqual(['today-strava'])
    expect(html).toContain('opacity:0.25;transform:scale(0.92)')
    expect(html).not.toContain('blur(')
    expect(html).toContain(`<div>${p.bigNone}</div>`)
    expect(html).toMatch(new RegExp(`inert="" aria-hidden="true">${p.bigNew}`))
  })

  it('재생: 판이 들어오기 전에는 inert, 선명하다가 1.0초부터 물러나고, 글자는 1.2~3.0초 «새 운동 습관은», 3.0초부터 «필요 없어요»다', () => {
    expect(render(0, 0, false)).toMatch(/<div inert="" aria-hidden="true" class="pointer-events-none"/)
    expect(render(0, 500, false)).not.toMatch(/<div inert="" aria-hidden="true" class="pointer-events-none"/)
    expect(render(0, 500, false)).toContain('opacity:1;transform:scale(1)')
    expect(render(0, 1500, false)).toContain(`opacity:${S3_RECEDED.opacity};transform:scale(${S3_RECEDED.scale});filter:blur(${S3_RECEDED.blur}px)`)
    expect(render(0, 500, false)).not.toContain(`<div>${p.bigNew}</div>`)
    expect(render(0, 2000, false)).toContain(`<div>${p.bigNew}</div>`)
    expect(render(0, 2000, false)).not.toContain(`<div>${p.bigNone}</div>`)
    expect(render(0, 3500, false)).toContain(`<div>${p.bigNone}</div>`)
    expect(render(0, 3500, false)).not.toContain(`<div>${p.bigNew}</div>`)
  })

  it('서비스에 없는 Strava 연결 카드·알약·칩을 만들지 않는다(판 안은 캡처 이미지뿐)', () => {
    for (const html of [render(0), render(0, 2000, false)]) {
      expect(html).not.toMatch(/연결하기|운동 기록이 자동으로|<svg/)
      expect(html.match(/<img/g)).toHaveLength(1)
    }
  })
})

describe('④ 친구 활동 피드와 이름표 커서', () => {
  const feed = () => {
    const rect1 = targetRect('feed-friends', 'feedRow1')!
    const rect3 = targetRect('feed-friends', 'feedRow3')!
    const view = captureView({
      winW: MENU_PANEL_WIDTH,
      winH: MENU_MID_PANEL_HEIGHT,
      aspect: 2532 / 1170,
      zoom: PHILOSOPHY_FEED_ZOOM,
      focus: { x: (48 + 1074 / 2) / 1170, y: (560 + 1100 / 2) / 2532 },
      anchor: PHILOSOPHY_FEED_ANCHOR,
    })
    return { view, p1: view.at({ x: rect1.x + rect1.w, y: rect1.y }), p3: view.at({ x: rect3.x + rect3.w, y: rect3.y }) }
  }

  it('움직임 줄이기는 피드 캡처, 이름표 둘이 최종 위치, 오른쪽 글자이고 숨은 요소가 없다', () => {
    const html = render(1)
    expect(shown(html)).toEqual(['feed-friends'])
    expect(html).toContain(p.people.haru)
    expect(html).toContain(p.people.min)
    expect(html).toContain(p.bigTogether)
    expect(html).not.toContain('inert=""')
    expect(cursors(html)).toHaveLength(2)
  })

  it('이름표는 첫째·셋째 행 상자의 오른쪽 끝 안쪽, 위쪽에서 조금 내려온 한 점에 놓이고 서로 겹치지 않는다', () => {
    const { p1, p3 } = feed()
    const [haru, min] = cursors(render(1, 3000, false))
    expect(haru.y).toBeCloseTo(p1.y + 6)
    expect(min.y).toBeCloseTo(p3.y + 6)
    expect(haru.x).toBeCloseTo(p1.x - 96)
    expect(haru.x).toBeLessThan(MENU_PANEL_WIDTH)
    expect(min.y - haru.y).toBeGreaterThan(80)
  })

  it('재생: 이하루 1.5초, 박민준 1.9초에 출발하고 출발 전에는 판 아래에서 inert이다', () => {
    const before = cursors(render(1, 1000, false))
    expect(before.map((c) => c.inert)).toEqual([true, true])
    expect(before.map((c) => c.y)).toEqual([450, 450])
    const mid = cursors(render(1, 1700, false))
    expect(mid.map((c) => c.inert)).toEqual([false, true])
    const after = cursors(render(1, 2500, false))
    expect(after.map((c) => c.inert)).toEqual([false, false])
    expect(after[0].y).toBeLessThan(450)
    expect(after[1].y).toBeLessThan(450)
  })

  it('판은 0.06초에 들어오고(그 전에는 inert) 오른쪽 열 글자는 0.5초에 나온다', () => {
    expect(render(1, 0, false)).toMatch(/<div inert="" aria-hidden="true"><div data-capture-panel/)
    expect(render(1, 200, false)).not.toMatch(/<div inert="" aria-hidden="true"><div data-capture-panel/)
    expect(render(1, 200, false)).toMatch(new RegExp(`inert="" aria-hidden="true" class="flex h-full items-center text-2xl font-extrabold break-keep">${p.bigTogether}`))
    expect(render(1, 800, false)).toMatch(new RegExp(`<div class="flex h-full items-center text-2xl font-extrabold break-keep">${p.bigTogether}`))
    expect(render(1, 800, false)).toContain('left:400px;width:216px')
  })
})

describe('⑤ 트라이브 선택이 0.6초 박자로 옮겨 가고 이름이 바뀐다', () => {
  it('선택 번호: 1.6초 전은 0, 그 뒤 0.6초마다 1씩 올라 5에서 멈춘다. 움직임 줄이기는 0이다', () => {
    expect([0, 1599].map((t) => tribePickIndex(t, false))).toEqual([0, 0])
    expect([1600, 2199, 2200, 2800, 3400, 4000, 4200, 4600, 5000].map((t) => tribePickIndex(t, false))).toEqual([1, 1, 2, 3, 4, 5, 5, 5, 5])
    expect(tribePickIndex(4700, true)).toBe(0)
    expect(S5_PICK_AT).toBe(1600)
    expect(S5_PICK_STEP_MS).toBe(600)
    expect(ENTER_MS).toBeLessThan(S5_PICK_STEP_MS)
  })

  it('움직임 줄이기는 선택 없음 캡처와 글자 «다섯 트라이브, 다섯 이야기»이고 이름 교체 줄은 없다', () => {
    const html = render(2)
    expect(shown(html)).toEqual(['tribe-pick-0'])
    expect(html).toContain(p.bigTribes)
    for (const name of p.tribeNames) expect(html).not.toContain(name)
    expect(html).not.toContain('inert=""')
  })

  it('재생: 층이 6장이고 선택 층이 차례로 위에 쌓이며 같은 박자로 이름이 바뀐다', () => {
    expect(render(2, 1000, false).match(/data-capture-id="tribe-pick-\d"/g)).toHaveLength(6)
    expect(shown(render(2, 1000, false))).toEqual(['tribe-pick-0'])
    for (let k = 1; k <= 5; k++) {
      const t = S5_PICK_AT + (k - 1) * S5_PICK_STEP_MS + 100
      const html = render(2, t, false)
      expect(shown(html).at(-1)).toBe(`tribe-pick-${k}`)
      expect(shown(html)).toHaveLength(k + 1)
      // 이름은 선택과 같은 순서(sort_order)로 바뀐다: k번째 이름만 보인다
      p.tribeNames.forEach((name, i) => {
        const on = new RegExp(`opacity:1;[^"]*">${name}</span>`).test(html)
        expect(on).toBe(i === k - 1)
      })
    }
    expect(shown(render(2, 4900, false)).at(-1)).toBe('tribe-pick-5')
  })

  it('이름 교체 줄은 1.6초 전에는 inert이고 큰 글자는 두 줄 글자 크기·이름은 굵기만 다르다', () => {
    expect(render(2, 1000, false)).toMatch(/inert="" aria-hidden="true" class="mt-2 text-2xl font-bold whitespace-nowrap break-keep"/)
    expect(render(2, 2000, false)).not.toMatch(/inert="" aria-hidden="true" class="mt-2/)
    expect(render(2, 2000, false)).toContain('class="text-2xl font-extrabold break-keep"')
    expect(render(2, 2000, false)).toContain('left:400px;width:216px')
  })

  it('큰 글자는 위쪽 가운데가 아니라 판 오른쪽 열에 있다(위쪽 큰 글자 클래스가 없다)', () => {
    expect(render(2, 2000, false)).not.toContain('text-3xl')
  })
})

describe('번들', () => {
  it('/intro 철학 장면은 내보낸 컨텐츠(content.json)·화면 props 조립을 읽지 않는다(트라이브 이름은 ko.ts)', () => {
    const source = fs.readFileSync(path.join(process.cwd(), 'src/components/intro/scenes/philosophyScenes.tsx'), 'utf8')
    expect(source).not.toMatch(/introCapture\/(content|buildProps|scenario|demoUser)|content\.json/)
  })

  it('지운 판 조립 코드가 어디서도 import되지 않는다', () => {
    const source = fs.readFileSync(path.join(process.cwd(), 'src/components/intro/scenes/philosophyScenes.tsx'), 'utf8')
    expect(source).not.toMatch(/FeedPanel|DEMO_|demoData|ListRow|RarityBadge|LabelChip|BadgeThumb|@\/components\/ui\/(Card|Button)/)
  })
})

describe('캡처가 없을 때', () => {
  it('항목이 없으면 글자 없는 빈 판 틀로 물러서고 이미지를 부르지 않으며 큰 글자는 나온다', async () => {
    vi.resetModules()
    vi.doMock('../../../../../public/intro/captures/targets.meta.json', () => ({ default: { version: 1, images: {} } }))
    const { PHILOSOPHY_SCENES: scenes } = await import('../philosophyScenes')
    const texts = [p.bigNone, p.bigTogether, p.bigTribes]
    scenes.forEach((scene, i) => {
      for (const reduced of [true, false]) {
        const html = renderToStaticMarkup(<scene.Component t={4000} reduced={reduced} />)
        expect(html).toContain('data-capture-panel')
        expect(html).not.toContain('data-capture-id')
        expect(html).not.toContain('/intro/captures/')
        expect(html).toContain(texts[i])
      }
    })
    // 가리킬 곳이 없으면 이름표를 그리지 않는다
    const Feed = scenes[1].Component
    expect(renderToStaticMarkup(<Feed t={4000} reduced={false} />)).not.toContain(p.people.haru)
  })
})

describe('가로 휴대폰(844×390) 크기: 판 안 글자가 화면 기준 12px 이상이다', () => {
  const stageToScreen = Math.min(844 / STAGE_WIDTH, 390 / STAGE_HEIGHT)
  it('③ 물러난 투데이(scale 0.92): 실제 12px 글자', () => {
    const panelScale = PHILOSOPHY_TODAY_WINDOW.width / CAPTURE_VIEWPORT_WIDTH
    expect(screenTextPx(CAPTURE_MIN_TEXT_PX, panelScale, PHILOSOPHY_TODAY_ZOOM, S3_RECEDED.scale) * stageToScreen).toBeGreaterThanOrEqual(12)
  })

  it('④ 친구 활동 피드(중경): 실제 12px 글자(eyebrow·시간)', () => {
    const panelScale = MENU_PANEL_WIDTH / CAPTURE_VIEWPORT_WIDTH
    expect(screenTextPx(CAPTURE_MIN_TEXT_PX, panelScale, PHILOSOPHY_FEED_ZOOM, CAMERA.mid.scale) * stageToScreen).toBeGreaterThanOrEqual(12)
  })

  it('⑤ 트라이브 카드(중경): 실제 14px 한 줄 소개', () => {
    const panelScale = PHILOSOPHY_TRIBE_WIDTH / CAPTURE_VIEWPORT_WIDTH
    expect(screenTextPx(14, panelScale, 1, CAMERA.mid.scale) * stageToScreen).toBeGreaterThanOrEqual(12)
  })
})
