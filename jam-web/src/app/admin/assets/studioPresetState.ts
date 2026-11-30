/**
 * 에셋 제작 탭 전체 값 ↔ 프리셋 `engine_state` v2(`mode: 'studio'`) 변환 (티켓 20261130_1530)
 *
 * 저장: 화면 상태 스냅샷 → `StudioEngineState`(JSON) + 올릴 파일(3D SVG·리본 업로드 스탬프·사용자 쉐입 원본).
 * 불러오기: 서버가 돌려준 `engineState` 원본을 검증해 화면에 되살릴 값(`LoadedStudio`)으로 바꾼다.
 * v1(`'3d'`)은 3D 값만, null은 설정 없음 — 지금과 같다. 깨진 값은 무시하고 경고 한 줄.
 * 형식·검증은 `@/lib/asset-generator/engineState`가 단일 원천이다. 캔버스·WebGL에 기대지 않는 순수 로직이다.
 *
 * 비율·오버레이 레이어는 기존 칸(`stage_ratio`, `layers`)이 맡으므로 여기에 담지 않는다.
 * 파일 보존 방식: 불러올 때 받아 둔 원문(Blob)을 화면이 기억하고, 다시 저장할 때 항상 다시 보낸다(서버는 주소를 덮어쓴다).
 */
import {
  MAX_STUDIO_CUSTOM_SHAPES,
  STUDIO_ENGINE_STATE_VERSION,
  STUDIO_RAND_KEYS,
  validateEngineState,
  type StudioEngineState,
  type StudioFileExt,
} from '@/lib/asset-generator/engineState'
import type { RibbonLayerConfig } from '@/lib/asset-generator'
import { ENGINE_STATE_IGNORED_WARNING, buildLogo3dState, engineSvgOf, resolveEngineLoad, sceneFromEngineState, ENGINE_SVG_LOAD_WARNING, type LoadedEngine } from './logo3d/logo3dEngineState'
import type { Logo3DSceneState } from './logo3d/logo3dConfig'
import {
  cloneState,
  INITIAL_STATE,
  type GlyphPreset,
  type RandomToggleState,
  type ShapeStudioState,
  type StudioEngineMode,
} from './shapeStudioConfig'

export const SHAPE_SOURCE_LOAD_WARNING =
  '사용자 쉐입을 불러오지 못했어요. 저장소에서 원본 파일을 받지 못해 화면에는 기본 쉐입으로 두었어요. 수정으로 연 프리셋을 변경 저장해도 기존 쉐입 파일은 그대로 남아요.'
export const RIBBON_SOURCE_LOAD_WARNING =
  '리본 업로드 스탬프를 불러오지 못했어요. 저장소에서 파일을 받지 못해 화면에는 글자 스탬프로 두었어요. 스탬프를 바꾸지 않고 수정으로 연 프리셋을 변경 저장하면 기존 파일이 그대로 남아요.'

/**
 * 불러올 때 파일을 받지 못해 화면에 없는 항목(티켓 20261130_1701). 사용자가 바꾸지 않은 채 저장하면
 * `keep: true`로 보내고, 서버가 덮어쓰는 프리셋 행의 기존 저장소 주소를 옮겨 담는다.
 */
export type StudioKeep = {
  shapes: { key: string; name: string; width: number; ext: StudioFileExt }[]
  ribbonUpload: { ext: StudioFileExt; fileName: string | null } | null
  /** 올린 3D SVG의 이름(없으면 빈 문자열). */
  svg: { name: string } | null
}

/** 저장할 때 화면에서 모아 오는 값. 파일 Blob은 호출부가 채운다. */
export type StudioSnapshot = {
  engineMode: StudioEngineMode
  shape: ShapeStudioState
  customPresets: GlyphPreset[]
  /** 글리프 키별 사용자 쉐입 원본. 원본이 없는 쉐입은 저장하지 않는다. */
  customSources: Record<string, Blob>
  ribbonLayer: RibbonLayerConfig
  /** 리본이 업로드 스탬프일 때 그 원본과 파일 이름. */
  ribbonUpload: { blob: Blob; fileName: string | null } | null
  logo3d: Logo3DSceneState
  randOn: RandomToggleState
  exportSize: number
  videoSize: number
  /** 불러올 때 받지 못한 항목. 사용자가 바꾼 항목은 호출부가 비운다(쉐입·3D는 여기서 한 번 더 걸러낸다). */
  keep?: StudioKeep | null
}

export type StudioSaveFiles = {
  engineSvg?: Blob
  ribbonSource?: Blob
  /** 글리프 키 → 원본. 폼 필드 이름은 `shapeSource_{키}`. */
  shapeSources: Record<string, Blob>
}

export function extOfBlob(blob: Blob, fileName?: string | null): StudioFileExt {
  if (blob.type.includes('svg')) return 'svg'
  if (blob.type.includes('png')) return 'png'
  return fileName && /\.svg$/i.test(fileName) ? 'svg' : 'png'
}

/** 화면 상태를 v2 저장 형식과 올릴 파일로 바꾼다. */
export function buildStudioEngineState(snap: StudioSnapshot): { engineState: StudioEngineState; files: StudioSaveFiles } {
  // 비율은 stage_ratio 칸이 맡는다.
  const shape: Record<string, unknown> = { ...cloneState(snap.shape) }
  delete shape.ratio
  delete shape.version

  const present = snap.customPresets
    .filter((p) => snap.customSources[p.glyph])
    .map((p) => ({
      key: p.glyph,
      name: p.name,
      width: p.width,
      ext: extOfBlob(snap.customSources[p.glyph], p.name),
    }))
  const keep = snap.keep ?? null
  // 받지 못한 쉐입도 상한(6개)에 함께 센다. 넘치면 번호가 작은(오래된) 것부터 뺀다.
  const keptShapes = (keep?.shapes ?? [])
    .filter((k) => !present.some((p) => p.key === k.key))
    .map((k) => ({ ...k, keep: true as const }))
  const keyNo = (key: string) => Number(key.replace('custom', '')) || 0
  const customShapes = [...keptShapes, ...present].sort((a, b) => keyNo(a.key) - keyNo(b.key)).slice(-MAX_STUDIO_CUSTOM_SHAPES)
  const shapeSources: Record<string, Blob> = {}
  for (const c of customShapes) if (snap.customSources[c.key]) shapeSources[c.key] = snap.customSources[c.key]

  const r = snap.ribbonLayer
  const upload = r.source.kind === 'upload' ? snap.ribbonUpload : null
  // 받지 못해 글자 J로 둔 업로드 스탬프는 사용자가 다른 스탬프를 고르지 않은 동안(호출부가 keep을 비운다) «유지»한다.
  const keptRibbon = keep?.ribbonUpload && !upload ? keep.ribbonUpload : null
  const ribbonSource: StudioEngineState['state']['ribbon']['source'] = keptRibbon
    ? { kind: 'upload', ext: keptRibbon.ext, ...(keptRibbon.fileName ? { fileName: keptRibbon.fileName } : {}), keep: true }
    : r.source.kind === 'letter'
      ? { kind: 'letter', letter: r.source.letter }
      : upload
        ? { kind: 'upload', ext: extOfBlob(upload.blob, upload.fileName), ...(upload.fileName ? { fileName: upload.fileName } : {}) }
        : { kind: 'letter', letter: 'J' } // 원본을 읽지 못한 업로드는 저장할 수 없어 기본 글자로 둔다

  const files: StudioSaveFiles = { shapeSources }
  const svg = engineSvgOf(snap.logo3d)
  if (svg) files.engineSvg = new Blob([svg.text], { type: 'image/svg+xml' })
  const logo3d = buildLogo3dState(snap.logo3d)
  if (!svg && keep?.svg) {
    // 새 SVG를 올리지 않았으면 기존 파일을 유지한다.
    logo3d.keep = true
    if (keep.svg.name) logo3d.svgName = keep.svg.name
  }
  if (r.source.kind === 'upload' && upload) files.ribbonSource = upload.blob

  const randOn = {} as StudioEngineState['state']['randOn']
  for (const key of STUDIO_RAND_KEYS) randOn[key] = !!snap.randOn[key]

  const engineState: StudioEngineState = {
    mode: 'studio',
    version: STUDIO_ENGINE_STATE_VERSION,
    state: {
      engineMode: snap.engineMode,
      shape: shape as unknown as StudioEngineState['state']['shape'],
      customShapes,
      ribbon: {
        sizePct: r.sizePct,
        blurPct: r.blurPct,
        rotationDeg: r.rotationDeg,
        followPath: r.followPath,
        direction: r.direction,
        backgroundColor: r.backgroundColor,
        startColor: r.startColor,
        endColor: r.endColor,
        linkStartToBackground: r.linkStartToBackground,
        irregularityPct: r.irregularityPct,
        seed: r.seed,
        speed: r.speed,
        gap: r.gap,
        count: r.count,
        source: ribbonSource,
      },
      logo3d,
      randOn,
      exportSize: snap.exportSize,
      videoSize: snap.videoSize,
    },
  }
  return { engineState, files }
}

/** 불러온 v2 프리셋에서 되살릴 값. 파일은 받아 온 Blob(받지 못했으면 null). */
export type LoadedStudio = {
  mode: 'studio'
  engineMode: StudioEngineMode
  /** 비율 없는 Shape 상태. 호출부가 비율(`stage_ratio`)을 더해 적용한다. */
  shape: Omit<ShapeStudioState, 'ratio'>
  customShapes: { key: string; name: string; width: number; file: Blob | null }[]
  ribbon: RibbonLayerConfig
  /** 업로드 스탬프의 받아 온 원본. 글자 스탬프면 null. */
  ribbonUpload: { blob: Blob; fileName: string | null } | null
  logo3d: Logo3DSceneState
  randOn: RandomToggleState
  exportSize: number
  videoSize: number
  /** 받지 못해 화면에 없는 항목(저장 때 «유지»로 보낸다). */
  keep: StudioKeep
}

export type AnyLoadedEngine = LoadedEngine | LoadedStudio

export type StudioFetchers = {
  fetchText: (url: string) => Promise<string>
  fetchBlob: (url: string) => Promise<Blob>
}

const defaultFetchers: StudioFetchers = {
  fetchText: async (url) => {
    const res = await fetch(url)
    if (!res.ok) throw new Error(`응답 ${res.status}`)
    return res.text()
  },
  fetchBlob: async (url) => {
    const res = await fetch(url)
    if (!res.ok) throw new Error(`응답 ${res.status}`)
    return res.blob()
  },
}

/**
 * 서버가 돌려준 `engineState` 원본을 화면에 되살릴 값으로 바꾼다.
 * null → 설정 없음(경고 없음), v1 `'3d'` → 3D 값만, v2 `'studio'` → 전체, 깨진 값 → 무시하고 경고.
 * 파일을 받지 못한 항목만 기본값으로 두고 경고를 모은다.
 */
export async function resolveStudioLoad(
  raw: unknown,
  fetchers: StudioFetchers = defaultFetchers
): Promise<{ engine: AnyLoadedEngine | null; warning: string | null }> {
  if (raw === null || raw === undefined) return { engine: null, warning: null }
  const checked = validateEngineState(raw)
  if (!checked.ok) return { engine: null, warning: ENGINE_STATE_IGNORED_WARNING }
  if (checked.value.mode === '3d') return resolveEngineLoad(raw, fetchers.fetchText)

  const s = checked.value.state
  const warnings: string[] = []

  const keep: StudioKeep = { shapes: [], ribbonUpload: null, svg: null }
  let svgText = ''
  if (s.logo3d.svgUrl) {
    try {
      svgText = await fetchers.fetchText(s.logo3d.svgUrl)
    } catch {
      warnings.push(ENGINE_SVG_LOAD_WARNING)
      keep.svg = { name: s.logo3d.svgName ?? '' }
    }
  }

  const customShapes: LoadedStudio['customShapes'] = []
  let shapeWarned = false
  for (const c of s.customShapes) {
    let file: Blob | null = null
    if (c.url) {
      try {
        file = await fetchers.fetchBlob(c.url)
      } catch {
        file = null
      }
    }
    if (!file && !shapeWarned) {
      warnings.push(SHAPE_SOURCE_LOAD_WARNING)
      shapeWarned = true
    }
    if (!file) keep.shapes.push({ key: c.key, name: c.name, width: c.width, ext: c.ext })
    customShapes.push({ key: c.key, name: c.name, width: c.width, file })
  }

  // 고른 사용자 쉐입을 받지 못했으면 선택을 기본 쉐입으로 되돌린다(없는 글리프를 가리키지 않게).
  const shape: LoadedStudio['shape'] = { ...cloneState(s.shape) } as LoadedStudio['shape']
  const glyphKey = shape.glyph
  if (glyphKey && /^custom\d+$/.test(glyphKey)) {
    const loaded = customShapes.find((c) => c.key === glyphKey)
    if (!loaded || !loaded.file) {
      const base = cloneState(INITIAL_STATE)
      shape.shape = base.shape
      shape.glyph = base.glyph
      shape.segments = base.segments
      shape.width = base.width
      shape.overlap = base.overlap
      shape.metaball = base.metaball
      shape.merge = base.merge
      shape.soft = base.soft
    }
  }

  const r = s.ribbon
  let ribbonUpload: LoadedStudio['ribbonUpload'] = null
  let source: RibbonLayerConfig['source'] = { kind: 'letter', letter: 'J' }
  if (r.source.kind === 'letter') {
    source = { kind: 'letter', letter: r.source.letter }
  } else if (r.source.url) {
    try {
      ribbonUpload = { blob: await fetchers.fetchBlob(r.source.url), fileName: r.source.fileName ?? null }
      source = { kind: 'upload', assetUrl: '' } // 호출부가 Blob으로 주소를 만들어 채운다
    } catch {
      warnings.push(RIBBON_SOURCE_LOAD_WARNING)
      keep.ribbonUpload = { ext: r.source.ext, fileName: r.source.fileName ?? null }
    }
  } else {
    warnings.push(RIBBON_SOURCE_LOAD_WARNING)
    keep.ribbonUpload = { ext: r.source.ext, fileName: r.source.fileName ?? null }
  }

  const ribbon: RibbonLayerConfig = {
    type: 'ribbon',
    source,
    sizePct: r.sizePct,
    blurPct: r.blurPct,
    rotationDeg: r.rotationDeg,
    followPath: r.followPath,
    direction: r.direction,
    backgroundColor: r.backgroundColor,
    startColor: r.startColor,
    endColor: r.endColor,
    linkStartToBackground: r.linkStartToBackground,
    irregularityPct: r.irregularityPct,
    seed: r.seed,
    speed: r.speed,
    gap: r.gap,
    count: r.count,
  }

  return {
    engine: {
      mode: 'studio',
      engineMode: s.engineMode,
      shape,
      customShapes,
      ribbon,
      ribbonUpload,
      logo3d: sceneFromEngineState(s.logo3d, svgText),
      randOn: { ...s.randOn },
      exportSize: s.exportSize,
      videoSize: s.videoSize,
      keep,
    },
    warning: warnings.length ? warnings.join(' ') : null,
  }
}
