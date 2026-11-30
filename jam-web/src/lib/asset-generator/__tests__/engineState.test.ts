/**
 * engineState — 프리셋 모드별 설정값 검증 (티켓 20261103_1736)
 * 실행: cd jam-web && npx vitest run src/lib/asset-generator/__tests__/engineState.test.ts
 */
import { describe, it, expect } from 'vitest'
import { DEFAULT_LOGO3D_PARAMS } from '@/lib/logo-3d/types'
import {
  ENGINE_STATE_TOO_LARGE_MESSAGE,
  ENGINE_STATE_UNSUPPORTED_MESSAGE,
  INVALID_ENGINE_STATE_MESSAGE,
  MAX_ENGINE_STATE_BYTES,
  parseEngineStateInput,
  validateEngineState,
} from '../engineState'

const HOST = 'ceehnkzdbecxwzxrhhns.supabase.co'

function makeRaw(overrides: Record<string, unknown> = {}) {
  return {
    mode: '3d',
    version: 1,
    state: {
      source: 'font',
      fontFamily: 'Poppins',
      fontWeight: 700,
      text: 'JAM',
      params: { ...DEFAULT_LOGO3D_PARAMS },
      paletteId: 'steel-sky',
      frameColor: '#9ba3ab',
      tileColor: '#7cc4f0',
      rotX: 14,
      rotY: 22,
      rotZ: 3,
      zoom: 100,
      view: 'perspective',
      ...overrides,
    },
  }
}

describe('validateEngineState', () => {
  it('정상 값은 알려진 필드만 담아 돌려준다', () => {
    const raw = makeRaw({ extra: 'x' })
    const res = validateEngineState(raw, HOST)
    expect(res.ok).toBe(true)
    if (res.ok) {
      expect(res.value.mode).toBe('3d')
      expect(res.value.state).not.toHaveProperty('extra')
      if (res.value.mode !== '3d') throw new Error('v1이어야 한다')
      expect(res.value.state.params).toEqual(DEFAULT_LOGO3D_PARAMS)
    }
  })

  it('객체가 아니거나 state가 없으면 형식 오류다', () => {
    for (const raw of [null, 'x', 3, [], { mode: '3d', version: 1 }, { mode: '3d', version: 1, state: [] }]) {
      expect(validateEngineState(raw, HOST).ok).toBe(false)
    }
    expect(validateEngineState({ mode: '3d', version: 1 }, HOST)).toEqual({ ok: false, message: INVALID_ENGINE_STATE_MESSAGE })
  })

  it('알 수 없는 mode·version은 지원하지 않는 설정이다', () => {
    expect(validateEngineState({ ...makeRaw(), mode: 'cube' }, HOST)).toEqual({ ok: false, message: ENGINE_STATE_UNSUPPORTED_MESSAGE })
    expect(validateEngineState({ ...makeRaw(), version: 2 }, HOST)).toEqual({ ok: false, message: ENGINE_STATE_UNSUPPORTED_MESSAGE })
  })

  it.each([
    ['숫자가 유한수가 아님', { rotX: Number.NaN }],
    ['줌이 0 이하', { zoom: 0 }],
    ['숫자 자리에 문자열', { fontWeight: '700' }],
    ['source 값이 틀림', { source: 'png' }],
    ['view 값이 틀림', { view: 'top' }],
    ['색이 #rrggbb가 아님', { frameColor: 'red' }],
    ['params 값이 유한수가 아님', { params: { ...DEFAULT_LOGO3D_PARAMS, depth: Number.POSITIVE_INFINITY } }],
    ['params 키가 빠짐', { params: { depth: 0.3 } }],
    ['svgUrl이 저장소 주소가 아님', { svgUrl: 'https://evil.com/a.svg' }],
    ['svgUrl이 http', { svgUrl: `http://${HOST}/a.svg` }],
  ])('%s이면 형식 오류다', (_label, override) => {
    expect(validateEngineState(makeRaw(override), HOST)).toEqual({ ok: false, message: INVALID_ENGINE_STATE_MESSAGE })
  })

  it('저장소 호스트의 svgUrl과 svgName은 통과한다', () => {
    const res = validateEngineState(makeRaw({ svgUrl: `https://${HOST}/images/a.svg`, svgName: 'logo.svg' }), HOST)
    expect(res.ok).toBe(true)
    if (res.ok) expect(res.value.state).toMatchObject({ svgUrl: `https://${HOST}/images/a.svg`, svgName: 'logo.svg' })
  })
})

describe('parseEngineStateInput', () => {
  it('JSON 문자열을 검증해 돌려준다', () => {
    expect(parseEngineStateInput(JSON.stringify(makeRaw()), HOST).ok).toBe(true)
  })

  it('JSON이 아니면 형식 오류다', () => {
    expect(parseEngineStateInput('{not json', HOST)).toEqual({ ok: false, message: INVALID_ENGINE_STATE_MESSAGE })
  })

  it('32KB를 넘으면 크기 오류이고 그 이하는 통과한다', () => {
    const big = JSON.stringify(makeRaw({ text: 'x'.repeat(10) })) + ' '.repeat(MAX_ENGINE_STATE_BYTES)
    expect(parseEngineStateInput(big, HOST)).toEqual({ ok: false, message: ENGINE_STATE_TOO_LARGE_MESSAGE })
    expect(parseEngineStateInput(JSON.stringify(makeRaw()) + ' '.repeat(100), HOST).ok).toBe(true)
  })
})

// ── v2 `studio`: 제작 탭 전체 값 (티켓 20261130_1530) ──
type Loose = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any -- 사유: 테스트 픽스처를 자유롭게 고치기 위한 느슨한 타입

function makeStudioRaw(patch: (state: Loose) => void = () => {}) {
  const state: Loose = {
    engineMode: 'shape',
    shape: {
      shape: 'tube',
      glyph: null,
      segments: [
        { h: 120, rt: 40, rb: 40, w: 100 },
        { h: 100, rt: 40, rb: 30, w: 100 },
      ],
      width: 300,
      overlap: 10,
      metaball: false,
      merge: 30,
      soft: 38,
      scale: 100,
      rotation: 0,
      warp: 0,
      grad: 'morning',
      colors: ['#6938ef', '#f8667f', '#ff9446', '#6f8cff', '#1c4fe0', '#9db4ff'],
      direction: 0,
      flow: 50,
      shift: 0,
      contour: 20,
      rim: 30,
      bgMode: 'gradient',
      bgA: '#3f78f2',
      bgB: '#f8607f',
      bgAngle: 135,
      grain: 10,
      animate: true,
      speed: 50,
      metal: 0,
      vivid: 0,
      seed: 3,
    },
    customShapes: [{ key: 'custom1', name: '별', width: 380, ext: 'png' }],
    ribbon: {
      sizePct: 22,
      blurPct: 0,
      rotationDeg: 0,
      followPath: false,
      direction: 'h',
      backgroundColor: '#ff1a00',
      startColor: '#ff1a00',
      endColor: '#ff4dff',
      linkStartToBackground: true,
      irregularityPct: 35,
      seed: 7,
      speed: 1500,
      gap: 14,
      count: 260,
      source: { kind: 'upload', ext: 'svg', fileName: 'stamp.svg' },
    },
    logo3d: makeRaw().state,
    randOn: Object.fromEntries(
      ['count', 'heights', 'radii', 'overlap', 'metaball', 'colors', 'size', 'rotation', 'warp', 'soft'].map((k) => [k, true])
    ),
    exportSize: 2048,
    videoSize: 1080,
  }
  patch(state)
  return { mode: 'studio', version: 2, state }
}

describe('validateEngineState — v2 studio', () => {
  it('정상 값은 알려진 필드만 담아 통과한다', () => {
    const raw = makeStudioRaw((s) => {
      s.extra = 1
      s.shape.extra = 1
    })
    const res = validateEngineState(raw, HOST)
    expect(res.ok).toBe(true)
    if (res.ok && res.value.mode === 'studio') {
      expect(res.value.state).not.toHaveProperty('extra')
      expect(res.value.state.shape).not.toHaveProperty('extra')
      expect(res.value.state.customShapes[0]).toEqual({ key: 'custom1', name: '별', width: 380, ext: 'png' })
    }
  })

  it('최대치(쉐입 6개·세그먼트 8개)도 크기 상한 안이다', () => {
    const text = JSON.stringify(
      makeStudioRaw((s) => {
        s.shape.segments = Array.from({ length: 8 }, () => ({ h: 120, rt: 40, rb: 40, w: 100 }))
        s.customShapes = Array.from({ length: 6 }, (_, i) => ({ key: `custom${i + 1}`, name: '가'.repeat(100), width: 380, ext: 'svg' }))
      })
    )
    expect(new TextEncoder().encode(text).length).toBeLessThan(MAX_ENGINE_STATE_BYTES)
    expect(parseEngineStateInput(text, HOST).ok).toBe(true)
  })

  it.each([
    ['모드가 틀림', (s: Loose) => (s.engineMode = 'cube')],
    ['색이 #rrggbb가 아님', (s: Loose) => (s.shape.bgA = 'red')],
    ['그라데이션 색이 6개가 아님', (s: Loose) => (s.shape.colors = ['#000000'])],
    ['수치가 유한수가 아님', (s: Loose) => (s.shape.grain = Number.NaN)],
    ['세그먼트가 9개', (s: Loose) => (s.shape.segments = Array.from({ length: 9 }, () => ({ h: 1, rt: 1, rb: 1, w: 1 })))],
    ['사용자 쉐입이 7개', (s: Loose) => (s.customShapes = Array.from({ length: 7 }, (_, i) => ({ key: `custom${i + 1}`, name: 'a', width: 1, ext: 'png' })))],
    ['사용자 쉐입 키가 경로 문자', (s: Loose) => (s.customShapes[0].key = '../x')],
    ['사용자 쉐입 확장자가 틀림', (s: Loose) => (s.customShapes[0].ext = 'gif')],
    ['랜덤 체크 값이 빠짐', (s: Loose) => delete s.randOn.soft],
    ['리본 방향이 틀림', (s: Loose) => (s.ribbon.direction = 'x')],
    ['리본 글자가 틀림', (s: Loose) => (s.ribbon.source = { kind: 'letter', letter: 'Z' })],
    ['리본 파일 주소가 외부 호스트', (s: Loose) => (s.ribbon.source.url = 'https://evil.com/a.svg')],
    ['쉐입 파일 주소가 외부 호스트', (s: Loose) => (s.customShapes[0].url = 'https://evil.com/a.png')],
    ['3D 값이 깨짐', (s: Loose) => (s.logo3d.zoom = 0)],
  ])('깨진 값은 거절한다: %s', (_label, patch) => {
    expect(validateEngineState(makeStudioRaw(patch), HOST)).toEqual({ ok: false, message: INVALID_ENGINE_STATE_MESSAGE })
  })

  it('저장소 주소는 허용 호스트일 때만 통과한다', () => {
    const ok = makeStudioRaw((s) => {
      s.customShapes[0].url = `https://${HOST}/images/asset-generator/presets/p/shape-custom1.png`
    })
    expect(validateEngineState(ok, HOST).ok).toBe(true)
  })

  it('v2가 아닌 studio 버전은 지원하지 않는다', () => {
    expect(validateEngineState({ ...makeStudioRaw(), version: 1 }, HOST)).toEqual({ ok: false, message: ENGINE_STATE_UNSUPPORTED_MESSAGE })
  })

  it('v1 3D 형식은 그대로 통과한다(호환)', () => {
    expect(validateEngineState(makeRaw(), HOST).ok).toBe(true)
  })
})

describe('validateEngineState — keep 표시(티켓 20261130_1701)', () => {
  it('쉐입·리본 업로드·3D의 keep: true를 허용하고 결과에 담는다', () => {
    const raw = makeStudioRaw((s) => {
      s.customShapes[0].keep = true
      s.ribbon.source = { kind: 'upload', ext: 'png', keep: true }
      s.logo3d.keep = true
    })
    const res = validateEngineState(raw, HOST)
    expect(res.ok).toBe(true)
    if (res.ok && res.value.mode === 'studio') {
      expect(res.value.state.customShapes[0].keep).toBe(true)
      const src = res.value.state.ribbon.source
      expect(src.kind === 'upload' && src.keep).toBe(true)
      expect(res.value.state.logo3d.keep).toBe(true)
    }
  })

  it.each([
    ['쉐입', (s: Loose) => (s.customShapes[0].keep = 'yes')],
    ['리본', (s: Loose) => (s.ribbon.source = { kind: 'upload', ext: 'png', keep: false })],
    ['3D', (s: Loose) => (s.logo3d.keep = 1)],
  ])('%s의 keep이 true가 아니면 거절한다', (_label, patch) => {
    expect(validateEngineState(makeStudioRaw(patch), HOST).ok).toBe(false)
  })
})
