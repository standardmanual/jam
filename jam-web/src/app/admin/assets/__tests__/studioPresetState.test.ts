/**
 * studioPresetState — 제작 탭 전체 값 ↔ 프리셋 engine_state v2 왕복 (티켓 20261130_1530)
 * 실행: cd jam-web && npx vitest run src/app/admin/assets/__tests__/studioPresetState.test.ts
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { INITIAL_RIBBON_LAYER } from '@/app/admin/asset-generator/assetGeneratorHelpers'
import { DEFAULT_LOGO3D_SCENE } from '../logo3d/logo3dConfig'
import { ENGINE_STATE_IGNORED_WARNING } from '../logo3d/logo3dEngineState'
import { INITIAL_RAND_TOGGLES, INITIAL_STATE, cloneState, type GlyphPreset } from '../shapeStudioConfig'
import {
  SHAPE_SOURCE_LOAD_WARNING,
  buildStudioEngineState,
  resolveStudioLoad,
  type LoadedStudio,
  type StudioSnapshot,
} from '../studioPresetState'

const HOST = 'ceehnkzdbecxwzxrhhns.supabase.co'

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', `https://${HOST}`)
})
afterEach(() => {
  vi.unstubAllEnvs()
})

const star: GlyphPreset = { id: 'glyph-custom1', name: '별', glyph: 'custom1', width: 380 }

function makeSnapshot(over: Partial<StudioSnapshot> = {}): StudioSnapshot {
  const shape = cloneState(INITIAL_STATE)
  shape.grain = 33
  shape.glyph = 'custom1'
  shape.shape = star.id
  return {
    engineMode: 'ribbon',
    shape,
    customPresets: [star],
    customSources: { custom1: new Blob(['png'], { type: 'image/png' }) },
    ribbonLayer: { ...INITIAL_RIBBON_LAYER, source: { kind: 'upload', assetUrl: 'blob:x' }, sizePct: 41 },
    ribbonUpload: { blob: new Blob(['<svg/>'], { type: 'image/svg+xml' }), fileName: 'stamp.svg' },
    logo3d: { ...DEFAULT_LOGO3D_SCENE, svgText: '<svg/>', svgName: 'logo.svg', text: 'ABC' },
    randOn: { ...INITIAL_RAND_TOGGLES, soft: true },
    exportSize: 1024,
    videoSize: 720,
    ...over,
  }
}

/** 서버가 파일을 올리고 주소를 채운 것처럼 만든다. */
function asStored(json: unknown) {
  const copy = JSON.parse(JSON.stringify(json))
  const s = copy.state
  s.customShapes.forEach((c: { key: string; ext: string; url?: string }) => {
    c.url = `https://${HOST}/images/asset-generator/presets/p1/shape-${c.key}.${c.ext}`
  })
  if (s.ribbon.source.kind === 'upload') s.ribbon.source.url = `https://${HOST}/images/asset-generator/presets/p1/ribbon-source.svg`
  if (s.logo3d.svgName) s.logo3d.svgUrl = `https://${HOST}/images/asset-generator/presets/p1/engine-3d.svg`
  return copy
}

const fetchers = {
  fetchText: async () => '<svg id="restored"/>',
  fetchBlob: async () => new Blob(['file'], { type: 'image/png' }),
}

describe('buildStudioEngineState', () => {
  it('비율을 빼고 제작 탭 전체 값과 올릴 파일을 만든다', () => {
    const { engineState, files } = buildStudioEngineState(makeSnapshot())
    expect(engineState.mode).toBe('studio')
    expect(engineState.version).toBe(2)
    expect(engineState.state.engineMode).toBe('ribbon')
    expect(engineState.state.shape).not.toHaveProperty('ratio')
    expect(engineState.state.shape.grain).toBe(33)
    expect(engineState.state.customShapes).toEqual([{ key: 'custom1', name: '별', width: 380, ext: 'png' }])
    expect(engineState.state.ribbon.source).toEqual({ kind: 'upload', ext: 'svg', fileName: 'stamp.svg' })
    expect(engineState.state.logo3d.text).toBe('ABC')
    expect(engineState.state.randOn.soft).toBe(true)
    expect(engineState.state.exportSize).toBe(1024)
    expect(engineState.state.videoSize).toBe(720)
    expect(files.ribbonSource).toBeInstanceOf(Blob)
    expect(files.engineSvg).toBeInstanceOf(Blob)
    expect(Object.keys(files.shapeSources)).toEqual(['custom1'])
    expect(JSON.stringify(engineState)).not.toContain('blob:')
  })

  it('3D 모드가 아니어도 3D 값을 함께 담는다', () => {
    const { engineState } = buildStudioEngineState(makeSnapshot({ engineMode: 'shape' }))
    expect(engineState.state.engineMode).toBe('shape')
    expect(engineState.state.logo3d.paletteId).toBe(DEFAULT_LOGO3D_SCENE.paletteId)
  })

  it('원본 파일이 없는 사용자 쉐입은 저장하지 않는다', () => {
    const { engineState } = buildStudioEngineState(makeSnapshot({ customSources: {} }))
    expect(engineState.state.customShapes).toEqual([])
  })

  it('글자 스탬프는 업로드 파일을 보내지 않는다', () => {
    const { engineState, files } = buildStudioEngineState(
      makeSnapshot({ ribbonLayer: { ...INITIAL_RIBBON_LAYER, source: { kind: 'letter', letter: 'A' } } })
    )
    expect(engineState.state.ribbon.source).toEqual({ kind: 'letter', letter: 'A' })
    expect(files.ribbonSource).toBeUndefined()
  })
})

describe('«유지» 항목(티켓 20261130_1701)', () => {
  const failAll = { fetchText: async () => { throw new Error('404') }, fetchBlob: async () => { throw new Error('404') } }

  it('받지 못한 쉐입·리본 스탬프·3D SVG를 keep으로 기록한다', async () => {
    const { engineState } = buildStudioEngineState(makeSnapshot())
    const { engine } = await resolveStudioLoad(asStored(engineState), failAll)
    const loaded = engine as LoadedStudio
    expect(loaded.keep.shapes).toEqual([{ key: 'custom1', name: '별', width: 380, ext: 'png' }])
    expect(loaded.keep.ribbonUpload).toEqual({ ext: 'svg', fileName: 'stamp.svg' })
    expect(loaded.keep.svg).toEqual({ name: 'logo.svg' })
  })

  it('모두 받았으면 keep은 비어 있다', async () => {
    const { engineState } = buildStudioEngineState(makeSnapshot())
    const { engine } = await resolveStudioLoad(asStored(engineState), fetchers)
    expect((engine as LoadedStudio).keep).toEqual({ shapes: [], ribbonUpload: null, svg: null })
  })

  it('바꾸지 않고 다시 저장하면 keep: true 항목으로 담고 파일은 보내지 않는다', async () => {
    const { engineState } = buildStudioEngineState(makeSnapshot())
    const { engine } = await resolveStudioLoad(asStored(engineState), failAll)
    const loaded = engine as LoadedStudio
    const { engineState: out, files } = buildStudioEngineState(
      makeSnapshot({
        customPresets: [],
        customSources: {},
        ribbonLayer: loaded.ribbon,
        ribbonUpload: null,
        logo3d: loaded.logo3d,
        keep: loaded.keep,
      })
    )
    expect(out.state.customShapes).toEqual([{ key: 'custom1', name: '별', width: 380, ext: 'png', keep: true }])
    expect(out.state.ribbon.source).toEqual({ kind: 'upload', ext: 'svg', fileName: 'stamp.svg', keep: true })
    expect(out.state.logo3d.keep).toBe(true)
    expect(out.state.logo3d.svgName).toBe('logo.svg')
    expect(files.shapeSources).toEqual({})
    expect(files.ribbonSource).toBeUndefined()
    expect(files.engineSvg).toBeUndefined()
  })

  it('사용자가 스탬프를 고르거나 새 SVG를 올리면 바꾼 값이 저장된다', () => {
    const keep = { shapes: [], ribbonUpload: { ext: 'svg' as const, fileName: 'stamp.svg' }, svg: { name: 'old.svg' } }
    // 스탬프를 글자로 바꾸면 page가 keep.ribbonUpload를 비운다.
    const letter = buildStudioEngineState(
      makeSnapshot({
        ribbonLayer: { ...INITIAL_RIBBON_LAYER, source: { kind: 'letter', letter: 'A' } },
        keep: { ...keep, ribbonUpload: null },
      })
    )
    expect(letter.engineState.state.ribbon.source).toEqual({ kind: 'letter', letter: 'A' })
    // 새 SVG를 올렸으면 keep을 쓰지 않는다.
    const svg = buildStudioEngineState(makeSnapshot({ keep }))
    expect(svg.engineState.state.logo3d).not.toHaveProperty('keep')
    expect(svg.files.engineSvg).toBeDefined()
  })

  it('받지 못한 쉐입도 6개 상한에 함께 세고 번호가 작은 것부터 뺀다', () => {
    const kept = [1, 2, 3, 4, 5].map((n) => ({ key: `custom${n}`, name: `k${n}`, width: 380, ext: 'png' as const }))
    const fresh: GlyphPreset = { id: 'glyph-custom6', name: '새것', glyph: 'custom6', width: 380 }
    const extra: GlyphPreset = { id: 'glyph-custom7', name: '또', glyph: 'custom7', width: 380 }
    const { engineState } = buildStudioEngineState(
      makeSnapshot({
        customPresets: [fresh, extra],
        customSources: { custom6: new Blob(['a'], { type: 'image/png' }), custom7: new Blob(['b'], { type: 'image/png' }) },
        keep: { shapes: kept, ribbonUpload: null, svg: null },
      })
    )
    expect(engineState.state.customShapes.map((c) => c.key)).toEqual(['custom2', 'custom3', 'custom4', 'custom5', 'custom6', 'custom7'])
  })
})

describe('resolveStudioLoad', () => {
  it('저장한 값이 왕복으로 그대로 돌아온다', async () => {
    const { engineState } = buildStudioEngineState(makeSnapshot())
    const { engine, warning } = await resolveStudioLoad(asStored(engineState), fetchers)
    expect(warning).toBeNull()
    expect(engine?.mode).toBe('studio')
    const loaded = engine as LoadedStudio
    expect(loaded.engineMode).toBe('ribbon')
    expect(loaded.shape.grain).toBe(33)
    expect(loaded.shape.glyph).toBe('custom1')
    expect(loaded.customShapes[0]).toMatchObject({ key: 'custom1', name: '별', width: 380 })
    expect(loaded.customShapes[0].file).toBeInstanceOf(Blob)
    expect(loaded.ribbon.sizePct).toBe(41)
    expect(loaded.ribbon.source.kind).toBe('upload')
    expect(loaded.ribbonUpload?.fileName).toBe('stamp.svg')
    expect(loaded.logo3d.svgText).toBe('<svg id="restored"/>')
    expect(loaded.logo3d.text).toBe('ABC')
    expect(loaded.randOn.soft).toBe(true)
    expect(loaded.exportSize).toBe(1024)
    expect(loaded.videoSize).toBe(720)
  })

  it('쉐입 원본을 받지 못하면 그 항목만 기본값으로 두고 경고한다', async () => {
    const { engineState } = buildStudioEngineState(makeSnapshot())
    const { engine, warning } = await resolveStudioLoad(asStored(engineState), {
      ...fetchers,
      fetchBlob: async (url) => {
        if (url.includes('shape-')) throw new Error('404')
        return new Blob(['file'])
      },
    })
    const loaded = engine as LoadedStudio
    expect(warning).toContain(SHAPE_SOURCE_LOAD_WARNING)
    expect(loaded.customShapes[0].file).toBeNull()
    expect(loaded.shape.glyph).toBeNull() // 없는 쉐입을 가리키지 않는다
    expect(loaded.shape.grain).toBe(33) // 나머지 값은 그대로
    expect(loaded.ribbonUpload).not.toBeNull()
  })

  it('리본 스탬프를 받지 못하면 글자 스탬프로 두고 경고한다', async () => {
    const { engineState } = buildStudioEngineState(makeSnapshot())
    const { engine, warning } = await resolveStudioLoad(asStored(engineState), {
      ...fetchers,
      fetchBlob: async (url) => {
        if (url.includes('ribbon-source')) throw new Error('404')
        return new Blob(['file'])
      },
    })
    const loaded = engine as LoadedStudio
    expect(warning).toContain('리본 업로드 스탬프를 불러오지 못했어요')
    expect(loaded.ribbon.source).toEqual({ kind: 'letter', letter: 'J' })
    expect(loaded.ribbonUpload).toBeNull()
  })

  it('null은 설정 없음(경고 없음)이다', async () => {
    expect(await resolveStudioLoad(null, fetchers)).toEqual({ engine: null, warning: null })
  })

  it('깨진 v2 값은 무시하고 경고한다', async () => {
    const { engineState } = buildStudioEngineState(makeSnapshot())
    const broken = JSON.parse(JSON.stringify(engineState))
    broken.state.shape.bgA = 'red'
    expect(await resolveStudioLoad(broken, fetchers)).toEqual({ engine: null, warning: ENGINE_STATE_IGNORED_WARNING })
  })

  it('v1 3D 형식은 3D 값만 되살린다(호환)', async () => {
    const v1 = {
      mode: '3d',
      version: 1,
      state: JSON.parse(JSON.stringify(buildStudioEngineState(makeSnapshot()).engineState.state.logo3d)),
    }
    const { engine } = await resolveStudioLoad(v1, fetchers)
    expect(engine?.mode).toBe('3d')
  })
})
