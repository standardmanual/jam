/**
 * @vitest-environment jsdom
 *
 * 폰 목업 (티켓 20261201_1850 C-7): 모든 캡처 판이 폰 안에 있고, 정착한 장면에서 캡처 이미지가 폰 화면 안에서 잘리지 않으며,
 * 폰이 무대 위·아래 여백 16 이상으로 들어가고, 베젤·펀치홀·화면 바탕이 정해진 토큰만 쓰는지 본다. 확대 상수·카메라 연출이 남지 않았는지도 본다.
 * 실행: cd jam-web && npx vitest run src/components/intro/scenes/__tests__/phoneMockup.test.tsx
 */
import fs from 'node:fs'
import path from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { captureMeta, type CaptureId } from '@/lib/introCapture/captureMeta'
import {
  CAPTURE_BLANK_SIZE,
  MENU_FAR_MARGIN,
  MENU_FAR_ROW_WIDTH,
  MENU_FAR_SCALE,
  MENU_FAR_TOP,
  MENU_PAN_FROM_X,
  MENU_PAN_TO_X,
  PHONE_BEZEL,
  PHONE_GAP,
  PHONE_HEIGHT,
  PHONE_SCALE,
  PHONE_SCREEN_HEIGHT,
  PHONE_SCREEN_WIDTH,
  PHONE_TOP,
  PHONE_WIDTH,
  STAGE_HEIGHT,
  STAGE_WIDTH,
} from '../../introConfig'
import { TapDot } from '../../motion/TapDot'
import { CapturePanel } from '../CapturePanel'
import { MENU_SCENES } from '../menuScenes'
import { OPEN_SCENES } from '../openScenes'
import { PhoneMockup } from '../PhoneMockup'
import { PHILOSOPHY_SCENES } from '../philosophyScenes'
import { SCENARIO_A_SCENES } from '../scenarioAScenes'
import { SCENARIO_B_SCENES } from '../scenarioBScenes'
import { SCENARIO_C_SCENES } from '../scenarioCScenes'
import { SCENARIO_D_SCENES } from '../scenarioDScenes'
import { phoneLeft, phoneTextBox, phoneView } from '../sceneKit'

const EPS = 0.6
const SRC = path.resolve(__dirname, '../../../..')
const read = (rel: string) => fs.readFileSync(path.join(SRC, rel), 'utf8')

/** 화면보다 긴 캡처(긴 캡처 넘김·컬렉션 상세). 이 캡처만 화면 아래로 이어지는 것이 허용된다 */
const LONG_CAPTURES = new Set<string>(['today-full', 'missions-full', 'collection-6', 'collection-9'])

describe('폰 크기와 무대 안 자리', () => {
  it('폰은 높이 328, 베젤 6이고 무대 위·아래 여백이 16 이상이다', () => {
    expect(PHONE_HEIGHT).toBe(328)
    expect(PHONE_BEZEL).toBe(6)
    expect(PHONE_SCREEN_HEIGHT).toBe(316)
    expect(PHONE_TOP).toBeGreaterThanOrEqual(16)
    expect(STAGE_HEIGHT - (PHONE_TOP + PHONE_HEIGHT)).toBeGreaterThanOrEqual(16)
  })

  it('화면 폭은 캡처 비율(390:844)을 따라 약 146이고 폰 폭은 약 158이며 화면 배율은 약 0.374다', () => {
    expect(PHONE_SCREEN_WIDTH / PHONE_SCREEN_HEIGHT).toBeCloseTo(CAPTURE_BLANK_SIZE.width / CAPTURE_BLANK_SIZE.height, 6)
    expect(PHONE_SCREEN_WIDTH).toBeCloseTo(146, 0)
    expect(PHONE_WIDTH).toBeCloseTo(158, 0)
    expect(PHONE_SCALE).toBeCloseTo(0.374, 3)
  })

  it('폰은 좌우 한쪽에 놓이고 큰 글자는 반대편에 있으며 서로 겹치지 않고 무대 안에 든다', () => {
    for (const phones of [1, 2]) {
      for (const side of ['left', 'right'] as const) {
        const slots = Array.from({ length: phones }, (_, i) => phoneLeft(side, i))
        const spans = slots.map((l) => [l, l + PHONE_WIDTH])
        for (const [a, b] of spans) {
          expect(a).toBeGreaterThanOrEqual(0)
          expect(b).toBeLessThanOrEqual(STAGE_WIDTH)
        }
        const text = phoneTextBox(side, phones)
        expect(text.left).toBeGreaterThanOrEqual(0)
        expect(text.left + text.width).toBeLessThanOrEqual(STAGE_WIDTH)
        if (phones === 1) expect(text.width).toBeGreaterThanOrEqual(220)
        expect(text.width).toBeLessThanOrEqual(260)
        for (const [a, b] of spans) expect(text.left + text.width <= a || text.left >= b).toBe(true)
        // 폰(묶음)은 무대 정중앙이 아니라 한쪽에 몰려 있다
        const group = [Math.min(...spans.map(([a]) => a)), Math.max(...spans.map(([, b]) => b))]
        expect(Math.abs((group[0] + group[1]) / 2 - STAGE_WIDTH / 2)).toBeGreaterThan(PHONE_WIDTH / 2)
      }
    }
  })

  it('폰 두 대는 같은 높이로 같은 선에 서고 간격 16이다', () => {
    expect(phoneLeft('left', 1) - phoneLeft('left', 0) - PHONE_WIDTH).toBe(PHONE_GAP)
    expect(PHONE_GAP).toBe(16)
  })

  it('⑥ 원경 5대: 폰이 무대 위·아래 여백 16을 지키고, 패닝 시작·끝에서 첫·끝 폰이 무대 안 여백 위치에 닿는다', () => {
    const height = PHONE_HEIGHT * MENU_FAR_SCALE
    expect(MENU_FAR_TOP).toBeGreaterThanOrEqual(16)
    expect(STAGE_HEIGHT - (MENU_FAR_TOP + height)).toBeGreaterThanOrEqual(16)
    expect(MENU_PAN_FROM_X).toBe(MENU_FAR_MARGIN)
    expect(MENU_PAN_TO_X + MENU_FAR_ROW_WIDTH).toBeCloseTo(STAGE_WIDTH - MENU_FAR_MARGIN, 6)
    expect(MENU_PAN_TO_X).toBeLessThan(MENU_PAN_FROM_X)
    // 가로 이동만 한다(위·아래 이동 없음)
    const Scene = MENU_SCENES[0].Component
    const html = renderToStaticMarkup(<Scene t={0} reduced />)
    expect(html).toMatch(/transform:translate\(-?[\d.]+px, 0px\) scale\(0\.75\)/)
  })
})

describe('폰 틀 모양', () => {
  const html = renderToStaticMarkup(
    <PhoneMockup screenWidth={PHONE_SCREEN_WIDTH} screenHeight={PHONE_SCREEN_HEIGHT}>
      <span />
    </PhoneMockup>,
  )

  it('베젤 면은 --background-inverse + 1px --border-on-page, 펀치홀은 --intro-stage-background, 화면 바탕은 --background다', () => {
    expect(html).toContain('background:var(--background-inverse)')
    expect(html).toContain('border:1px solid var(--border-on-page)')
    expect(html).toContain('background:var(--intro-stage-background)')
    expect(html).toContain('background:var(--background)')
    expect(html).toContain('rounded-3xl')
    expect(html).toContain('rounded-2xl')
  })

  it('장식이라 aria-hidden이고 눌림을 받지 않으며, 그림자·유리·그라데이션·레드 면·시계 글자가 없다', () => {
    expect(html).toContain('aria-hidden="true"')
    expect(html).toContain('pointer-events:none')
    expect(html).not.toMatch(/shadow|blur|gradient|backdrop|jam-red|coral|brand|<svg|<button/i)
    expect(html.match(/<span/g)).toHaveLength(2) // 화면 안 자리 표시 1 + 펀치홀 1
  })

  it('폰 바깥 크기는 화면 + 베젤 6씩이고 펀치홀은 가운데 위(화면 위에서 6 아래, 지름 6)다', () => {
    expect(html).toContain(`width:${PHONE_WIDTH}px;height:${PHONE_HEIGHT}px`)
    expect(html).toContain(`left:${(PHONE_WIDTH - 6) / 2}px;top:${PHONE_BEZEL + 6}px;width:6px;height:6px`)
  })
})

describe('캡처가 없으면 같은 크기의 글자 없는 빈 폰 화면이다', () => {
  it('이미지·글자·요청이 없다', () => {
    const html = renderToStaticMarkup(<CapturePanel layers={[{ id: null, visible: true }]} view={phoneView([])} />)
    expect(html).toContain('data-phone-mockup')
    expect(html).toContain(`width:${PHONE_WIDTH}px;height:${PHONE_HEIGHT}px`)
    expect(html).not.toContain('<img')
    expect(html.replace(/<[^>]+>/g, '')).toBe('')
  })

  it('항목이 없는 캡처 id도 이미지를 부르지 않는다', () => {
    const html = renderToStaticMarkup(<CapturePanel layers={[{ id: 'today', visible: true }]} view={phoneView(['today'])} meta={{ version: 1, images: {} }} />)
    expect(html).not.toContain('<img')
  })
})

describe('캡처 이미지는 폰 화면 폭 100%로 네 가장자리가 잘리지 않는다', () => {
  const ids = Object.keys(captureMeta.images) as CaptureId[]

  it('실제 캡처 meta의 모든 캡처(긴 캡처 제외): 이미지가 화면 안에 통째로 들어오고 위·왼쪽에 붙는다', () => {
    expect(ids.length).toBeGreaterThan(0)
    for (const id of ids) {
      if (LONG_CAPTURES.has(id)) continue
      const view = phoneView([id])
      expect(view.width).toBeCloseTo(PHONE_SCREEN_WIDTH, 6)
      expect(view.tx).toBeCloseTo(0, 6)
      expect(view.ty).toBeCloseTo(0, 6)
      // 높이: 화면을 넘지 않는다(캡처 비율이 화면 비율보다 가로로 넓으면 아래가 비는 것은 허용 — 잘림은 아니다)
      expect(view.height, id).toBeLessThanOrEqual(PHONE_SCREEN_HEIGHT + EPS)
    }
  })

  it('긴 캡처는 시작·끝 모두 화면을 가득 채운다(위·아래 빈 구간 없음)', () => {
    const view = phoneView(['today-full'])
    for (const scrollY of [0, view.maxScroll / 2, view.maxScroll, view.maxScroll + 500]) {
      const v = phoneView(['today-full'], scrollY)
      expect(v.ty).toBeLessThanOrEqual(0.0001)
      expect(v.ty + v.height).toBeGreaterThanOrEqual(PHONE_SCREEN_HEIGHT - 0.0001)
    }
  })
})

describe('모든 캡처 판은 폰 목업 안에 있다', () => {
  const scenes = [OPEN_SCENES[1], ...PHILOSOPHY_SCENES, ...MENU_SCENES, ...SCENARIO_D_SCENES, ...SCENARIO_B_SCENES, ...SCENARIO_C_SCENES, ...SCENARIO_A_SCENES]
  const TIMES = [0, 500, 3000, 6000, 9000, 11000]

  it.each(scenes.map((s) => [s.id, s] as const))('%s: 이미지·캡처 판이 모두 폰 목업 안에 있고 폰 틀이 없는 캡처 판이 없다', (_id, scene) => {
    for (const [t, reduced] of [...TIMES.map((x) => [x, false] as const), [0, true] as const]) {
      const Scene = scene.Component
      document.body.innerHTML = renderToStaticMarkup(<Scene t={t} reduced={reduced} />)
      for (const el of document.body.querySelectorAll('img[data-capture-id], [data-capture-panel]')) expect(el.closest('[data-phone-mockup]')).not.toBeNull()
      // 폰 한 대마다 캡처 판이 정확히 하나다(폰 안 화면은 캡처 외의 다른 DOM이 아니다)
      for (const phone of document.body.querySelectorAll('[data-phone-mockup]')) expect(phone.querySelectorAll('[data-capture-panel]')).toHaveLength(1)
    }
  })
})

describe('손가락 점·큰 글자 크기(폰 밖만 12px 검사)', () => {
  const stageToScreen = Math.min(844 / STAGE_WIDTH, 390 / STAGE_HEIGHT)
  it('손가락 점 지름이 화면 기준 12px 이상이다', () => {
    const html = renderToStaticMarkup(<TapDot elapsedMs={0} from={{ x: 0, y: 0 }} to={{ x: 10, y: 10 }} moveMs={600} />)
    const sizes = [...html.matchAll(/width:(\d+)px;height:\1px/g)].map((m) => Number(m[1]))
    expect(sizes.length).toBeGreaterThan(0)
    expect(Math.min(...sizes) * stageToScreen).toBeGreaterThanOrEqual(12)
  })

  it('큰 글자(text-2xl 24px·text-3xl 30px)는 화면 기준 12px 이상이다', () => {
    expect(24 * stageToScreen).toBeGreaterThanOrEqual(12)
  })
})

describe('확대·카메라 연출이 남지 않는다', () => {
  it('introConfig에 CAMERA·확대 배율·확대 중심 상수가 없다', () => {
    const source = read('components/intro/introConfig.ts')
    expect(source).not.toMatch(/\bCAMERA\b|CameraDistance|\w+_ZOOM\b(?!_)|\w+_ANCHOR\b|\bPANEL_HEIGHT\b|MENU_NEAR_CENTER_X/)
    // 영상 마무리 ㉙의 탭바 확대 진입은 그대로다
    expect(source).toContain('ENDING_ZOOM_SCALE')
  })

  it('IntroStage에 Camera가 없고 장면 파일이 카메라·확대 중심 상수를 쓰지 않는다', () => {
    expect(read('components/intro/IntroStage.tsx')).not.toMatch(/export function Camera|CAMERA/)
    for (const file of ['menuScenes', 'openScenes', 'philosophyScenes', 'scenarioAScenes', 'scenarioBScenes', 'scenarioCScenes', 'scenarioDScenes', 'sceneKit', 'CapturePanel']) {
      expect(read(`components/intro/scenes/${file}.tsx`), file).not.toMatch(/<Camera|CAMERA\.|(?<!TABBAR)_ZOOM\b|_ANCHOR\b|MENU_PANEL_WIDTH|MENU_MID_PANEL_HEIGHT/)
    }
  })

  it('㉙ 마무리는 실제 탭바 컴포넌트와 확대 진입을 그대로 쓴다', () => {
    const source = read('components/intro/scenes/endingScenes.tsx')
    expect(source).toContain('TabBarStatic')
    expect(source).toContain('ENDING_ZOOM_SCALE')
  })

  it('새 토큰·정본 변경 없이 폰 틀이 기존 토큰만 쓴다(PhoneMockup에 색 리터럴이 없다)', () => {
    const source = read('components/intro/scenes/PhoneMockup.tsx')
    expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(|oklch\(/)
  })
})
