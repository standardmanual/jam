'use client'

/**
 * 어드민 디자인 > 에셋 — 통합 에셋 스튜디오 (티켓 20261022_1318)
 *
 * Shape Studio v2(WebGL 세그먼트·메타볼·글자 SDF)와 에셋 제너레이터(2D 리본 곡선 이동 엔진·
 * 마스터 시드) 두 가지 생성 모드를 지원하며, 이미지·텍스트 오버레이 레이어 합성, 서버 DB 프리셋
 * 저장·불러오기(`PresetPanel`), 콘텐츠 바로 적용(`ApplyTab`)을 단일 화면에서 제공한다.
 */

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { toast } from 'sonner'
import { Button } from '@/components/admin/ui/button'
import {
  choice,
  deriveRibbonFromSeed,
  type ImageLayerConfig,
  type LetterKey,
  type OverlayLayerConfig,
  type RandomRibbonValues,
  type RibbonLayerConfig,
  type StageRatio,
  type TextLayerConfig,
} from '@/lib/asset-generator'
import {
  computeInitialImageWidthPct,
  createImageLayer,
  createTextLayer,
  deselectIfRemoved,
  generateRandomSeed,
  INITIAL_RIBBON_LAYER,
  LETTER_KEYS,
  moveImageLayer,
  readImageNaturalWidth,
  removeImageLayer,
  resolveStageSize,
} from '@/app/admin/asset-generator/assetGeneratorHelpers'
import type { Logo3DParams } from '@/lib/logo-3d/types'
import Logo3DViewport, { type Logo3DViewportHandle } from './logo3d/Logo3DViewport'
import {
  applyLogo3DPatch,
  DEFAULT_LOGO3D_SCENE,
  initialStudioStateFor,
  paletteScenePatch,
  paletteStagePatch,
  studioStageProps,
  type Logo3DPalette,
  type Logo3DSceneState,
} from './logo3d/logo3dConfig'
import { DEFAULT_LOGO_SVG_LABEL } from './logo3d/logo3dDefaultSvg'
import { buildStudioEngineState, extOfBlob, type AnyLoadedEngine, type LoadedStudio, type StudioKeep } from './studioPresetState'
import { useLogo3DOutline } from './logo3d/useLogo3DOutline'
import ShapeStudioPanel from './ShapeStudioPanel'
import ShapeStudioViewport, { type ShapeStudioViewportHandle } from './ShapeStudioViewport'
import {
  BUILTIN_GLYPHS,
  cloneState,
  engineModeSupports,
  GLYPH_PRESETS,
  GT,
  hasActiveRandomOption,
  INITIAL_RAND_TOGGLES,
  INITIAL_STATE,
  isGlyphPreset,
  parseEngineModeParam,
  randomizeState,
  seg,
  SHAPE_PRESETS,
  VIDEO_SEC,
  withPrimitiveField,
  type AnyShapePreset,
  type BackgroundMode,
  type CanvasRatio,
  type GlyphDefinition,
  type GlyphPreset,
  type GradientPreset,
  type RandomOptionKey,
  type RandomToggleState,
  type SegmentItem,
  type ShapeStudioState,
  type StudioEngineMode,
} from './shapeStudioConfig'

function loadImageFile(file: Blob): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      res(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      rej(new Error('이미지를 읽을 수 없어요. 올바른 PNG 또는 SVG인지 확인해 주세요.'))
    }
    img.src = url
  })
}

/**
 * 사용자 쉐입 원본(PNG·SVG)에서 글리프 마스크를 만든다. 쉐입 추가와 프리셋 불러오기가 같은 코드를 쓴다(티켓 20261130_1530).
 * 윤곽을 찾지 못하면 안내 문구와 함께 던진다.
 */
async function buildShapeMask(file: Blob): Promise<{ iw: number; ih: number; mask: Uint8Array }> {
  const img = await loadImageFile(file)
  let iw = img.naturalWidth || 0
  let ih = img.naturalHeight || 0
  if (!iw || !ih) {
    iw = 300
    ih = 300
  }
  const sc = (0.8 * GT) / Math.max(iw, ih)
  const dw = Math.max(2, Math.round(iw * sc))
  const dh = Math.max(2, Math.round(ih * sc))

  const tc = document.createElement('canvas')
  tc.width = dw
  tc.height = dh
  const tx = tc.getContext('2d', { willReadFrequently: true })
  if (!tx) throw new Error('캔버스를 초기화할 수 없어요.')
  tx.drawImage(img, 0, 0, dw, dh)
  const tp = tx.getImageData(0, 0, dw, dh).data
  let transparent = 0
  for (let i = 0; i < dw * dh; i++) {
    if (tp[i * 4 + 3] < 250) transparent++
  }
  const useAlpha = transparent > dw * dh * 0.01
  const ci = [0, dw - 1, (dh - 1) * dw, dw * dh - 1].map((i) => [
    tp[i * 4],
    tp[i * 4 + 1],
    tp[i * 4 + 2],
  ])
  const bg = [0, 1, 2].map((k) => ci.reduce((acc, x) => acc + x[k], 0) / 4)

  const c = document.createElement('canvas')
  c.width = GT
  c.height = GT
  const ctx = c.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('캔버스를 초기화할 수 없어요.')
  ctx.drawImage(img, Math.round((GT - dw) / 2), Math.round((GT - dh) / 2), dw, dh)
  const px = ctx.getImageData(0, 0, GT, GT).data
  const n = GT * GT
  const mask = new Uint8Array(n)
  let count = 0
  for (let i = 0; i < n; i++) {
    const al = px[i * 4 + 3]
    if (al <= 127) continue
    if (useAlpha) {
      mask[i] = 1
      count++
    } else {
      const d =
        Math.abs(px[i * 4] - bg[0]) +
        Math.abs(px[i * 4 + 1] - bg[1]) +
        Math.abs(px[i * 4 + 2] - bg[2])
      if (d > 90) {
        mask[i] = 1
        count++
      }
    }
  }
  if (count < n * 0.003) {
    throw new Error(
      '쉐입 윤곽을 찾지 못했어요. 배경이 투명하거나 단색인 이미지를 사용해 주세요.'
    )
  }
  if (count > n * 0.9) {
    throw new Error(
      '이미지 전체가 쉐입으로 인식됐어요. 배경이 투명하거나 단색인 이미지를 사용해 주세요.'
    )
  }
  return { iw, ih, mask }
}

function applyRandomRibbon(
  random: RandomRibbonValues,
  prev: RibbonLayerConfig
): RibbonLayerConfig {
  return {
    ...prev,
    backgroundColor: random.backgroundColor,
    endColor: random.endColor,
    linkStartToBackground: random.linkStartToBackground,
    startColor: random.linkStartToBackground ? random.backgroundColor : prev.startColor,
    sizePct: random.sizePct,
    blurPct: random.blurPct,
    rotationDeg: random.rotationDeg,
    followPath: random.followPath,
    direction: random.direction,
    irregularityPct: random.irregularityPct,
    seed: random.seed,
    speed: random.speed,
    gap: random.gap,
    count: random.count,
  }
}

/**
 * 주소의 `?mode=`로 처음 모드를 정한다(옛 `/admin/logo-3d`가 `?mode=3d`로 들어온다, 티켓 20261103_1738).
 * `useSearchParams`는 정적 페이지에서 Suspense 경계가 없으면 빌드가 실패한다(Next 문서) — 경계 안에서만 읽는다.
 */
export default function AdminAssetsShapeStudioPage() {
  return (
    <Suspense fallback={null}>
      <AssetsStudioFromQuery />
    </Suspense>
  )
}

function AssetsStudioFromQuery() {
  const searchParams = useSearchParams()
  return <AssetsStudio initialEngineMode={parseEngineModeParam(searchParams.get('mode'))} />
}

function AssetsStudio({ initialEngineMode }: { initialEngineMode: StudioEngineMode }) {
  const [engineMode, setEngineMode] = useState<StudioEngineMode>(initialEngineMode)
  const [state, setState] = useState<ShapeStudioState>(() => {
    // 3D로 처음 열 때만 공유 배경을 첫 팔레트(스틸 · 하늘)의 배경으로 시작한다.
    const s = initialStudioStateFor(initialEngineMode, cloneState(INITIAL_STATE))
    if (s.width < 500) s.width = 500
    return s
  })
  // 3D 모드 고유 상태(입력·두께·색·시점). 배경·그레인·비율은 위 state(Shape와 공유)를 쓴다.
  const [logo3d, setLogo3d] = useState<Logo3DSceneState>(DEFAULT_LOGO3D_SCENE)
  const [history, setHistory] = useState<ShapeStudioState[]>([])
  const [randOn, setRandOn] = useState<RandomToggleState>(() => ({ ...INITIAL_RAND_TOGGLES }))
  const [customPresets, setCustomPresets] = useState<GlyphPreset[]>([])
  const [glyphsMap, setGlyphsMap] = useState<Record<string, GlyphDefinition>>(() => ({
    ...BUILTIN_GLYPHS,
  }))

  const [ribbonLayer, setRibbonLayer] = useState<RibbonLayerConfig>(INITIAL_RIBBON_LAYER)
  const [uploadedRibbonFileName, setUploadedRibbonFileName] = useState<string | null>(null)

  const [overlayLayers, setOverlayLayers] = useState<OverlayLayerConfig[]>([])
  const [selectedOverlayLayerId, setSelectedOverlayLayerId] = useState<string | null>(null)

  const [statusText, setStatusText] = useState('실시간 렌더링')
  const [exportSize, setExportSize] = useState(2048)
  const [videoSize, setVideoSize] = useState(1080)
  const [exportBusy, setExportBusy] = useState(false)
  const [videoRecording, setVideoRecording] = useState(false)
  const [videoButtonLabel, setVideoButtonLabel] = useState(`동영상 저장 (${VIDEO_SEC}초)`)

  const viewportRef = useRef<ShapeStudioViewportHandle | null>(null)
  const logo3dViewportRef = useRef<Logo3DViewportHandle | null>(null)
  const shapeFileInputRef = useRef<HTMLInputElement | null>(null)
  const customCountRef = useRef(0)
  // 사용자 쉐입 원본 파일(글리프 키별). 프리셋 저장 때 다시 보낸다(티켓 20261130_1530).
  const customSourcesRef = useRef<Record<string, Blob>>({})
  // 리본 업로드 스탬프 원본. 프리셋 저장 때 다시 보낸다.
  const ribbonUploadRef = useRef<{ blob: Blob; fileName: string | null } | null>(null)
  const customPresetsRef = useRef<GlyphPreset[]>(customPresets)
  /** 불러올 때 파일을 받지 못해 화면에 없는 항목. 사용자가 바꾸지 않은 채 저장하면 서버가 기존 파일을 유지한다(티켓 20261130_1701). */
  const keepRef = useRef<StudioKeep | null>(null)
  const uploadedRibbonUrlRef = useRef<string | null>(null)
  const imageLayerUrlsRef = useRef<Set<string>>(new Set())

  // 폰트·SVG → 윤곽 → 3D 형상. 3D 모드가 아니면 폰트를 받지도 형상을 만들지도 않는다.
  const is3d = engineMode === '3d'
  const supports = engineModeSupports(engineMode)
  const outline3d = useLogo3DOutline({
    enabled: is3d,
    source: logo3d.source,
    fontFamily: logo3d.fontFamily,
    fontWeight: logo3d.fontWeight,
    text: logo3d.text,
    svgText: logo3d.svgText,
    params: logo3d.params,
  })

  const stateRef = useRef<ShapeStudioState>(state)
  const randOnRef = useRef<RandomToggleState>(randOn)
  const engineModeRef = useRef<StudioEngineMode>(engineMode)

  useEffect(() => {
    stateRef.current = state
  }, [state])

  useEffect(() => {
    randOnRef.current = randOn
  }, [randOn])

  useEffect(() => {
    engineModeRef.current = engineMode
  }, [engineMode])

  useEffect(() => {
    customPresetsRef.current = customPresets
  }, [customPresets])

  useEffect(() => {
    const imageLayerUrls = imageLayerUrlsRef.current
    return () => {
      if (uploadedRibbonUrlRef.current) URL.revokeObjectURL(uploadedRibbonUrlRef.current)
      imageLayerUrls.forEach((url) => URL.revokeObjectURL(url))
      imageLayerUrls.clear()
    }
  }, [])

  const remember = useCallback((snapshot: ShapeStudioState) => {
    setHistory((prev) => {
      const next = [...prev, cloneState(snapshot)]
      if (next.length > 50) next.shift()
      return next
    })
  }, [])

  const handleUndo = useCallback(() => {
    setHistory((prev) => {
      if (!prev.length) return prev
      const next = [...prev]
      const popped = next.pop()
      if (popped) {
        setState(popped)
      }
      return next
    })
  }, [])

  const handleRandomizeShape = useCallback(() => {
    const cur = stateRef.current
    const toggles = randOnRef.current
    if (!hasActiveRandomOption(cur, toggles)) {
      toast('랜덤 생성할 항목을 하나 이상 체크해 주세요.')
      return
    }
    remember(cur)
    setState(randomizeState(cur, toggles))
  }, [remember])

  const handleRandomizeRibbonAll = useCallback(() => {
    const random = deriveRibbonFromSeed(generateRandomSeed())
    setRibbonLayer((prev) => ({
      ...applyRandomRibbon(random, prev),
      source:
        prev.source.kind === 'upload'
          ? prev.source
          : { kind: 'letter', letter: choice(LETTER_KEYS) },
    }))
  }, [])

  const handleRandomizeActiveMode = useCallback(() => {
    if (!engineModeSupports(engineModeRef.current).randomize) return
    if (engineModeRef.current === 'ribbon') {
      handleRandomizeRibbonAll()
    } else {
      handleRandomizeShape()
    }
  }, [handleRandomizeRibbonAll, handleRandomizeShape])

  const handleReset = useCallback(() => {
    remember(stateRef.current)
    setState(initialStudioStateFor(engineMode, cloneState(INITIAL_STATE)))
    setRibbonLayer(INITIAL_RIBBON_LAYER)
    setLogo3d(DEFAULT_LOGO3D_SCENE)
    if (uploadedRibbonUrlRef.current) {
      URL.revokeObjectURL(uploadedRibbonUrlRef.current)
      uploadedRibbonUrlRef.current = null
    }
    ribbonUploadRef.current = null
    keepRef.current = null
    setUploadedRibbonFileName(null)
    viewportRef.current?.resetMotionTime()
    toast('처음 설정으로 돌아왔어요.')
  }, [engineMode, remember])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const activeTag = document.activeElement?.tagName ?? ''
      if (['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'].includes(activeTag)) return
      if (e.code === 'Space') {
        e.preventDefault()
        handleRandomizeActiveMode()
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        handleUndo()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleRandomizeActiveMode, handleUndo])

  const allPresets = useMemo<AnyShapePreset[]>(
    () => [...GLYPH_PRESETS, ...SHAPE_PRESETS, ...customPresets],
    [customPresets]
  )

  const handleSelectShapePreset = useCallback(
    (p: AnyShapePreset) => {
      remember(stateRef.current)
      setState((prev) => {
        const next = cloneState(prev)
        next.shape = p.id
        next.width = p.width
        if (isGlyphPreset(p)) {
          next.glyph = p.glyph
          next.soft = 24
        } else {
          next.glyph = null
          next.soft = 38
          next.segments = cloneState(p.segments)
          next.overlap = p.overlap
          next.metaball = p.metaball
          next.merge = p.merge
        }
        return next
      })
    },
    [remember]
  )

  const handleAddShapeFile = useCallback(
    async (file: File) => {
      try {
        const name = file.name || 'shape'
        const isSvg = /\.svg$/i.test(name) || file.type === 'image/svg+xml'
        const isPng = /\.png$/i.test(name) || file.type === 'image/png'
        if (!isSvg && !isPng) {
          throw new Error('PNG 또는 SVG 파일만 추가할 수 있어요.')
        }
        if (file.size > 8 * 1024 * 1024) {
          throw new Error('8MB 이하의 파일을 선택해 주세요.')
        }
        const { iw, ih, mask } = await buildShapeMask(file)

        customCountRef.current += 1
        const key = `custom${customCountRef.current}`
        const preset: GlyphPreset = {
          id: `glyph-${key}`,
          name: name.replace(/\.(png|svg)$/i, ''),
          glyph: key,
          width: 380,
        }

        const nextCustomPresets = [...customPresetsRef.current, preset]
        const removedPreset = nextCustomPresets.length > 6 ? nextCustomPresets.shift() : undefined
        customSourcesRef.current = { ...customSourcesRef.current, [key]: file }
        if (removedPreset) delete customSourcesRef.current[removedPreset.glyph]
        customPresetsRef.current = nextCustomPresets
        setCustomPresets(nextCustomPresets)
        setGlyphsMap((prev) => {
          const next: Record<string, GlyphDefinition> = {
            ...prev,
            [key]: { box: [0, 0, iw, ih], mask },
          }
          if (removedPreset) {
            delete next[removedPreset.glyph]
          }
          return next
        })

        remember(stateRef.current)
        setState((prev) => ({
          ...cloneState(prev),
          shape: preset.id,
          width: preset.width,
          glyph: key,
          soft: 24,
        }))
        toast(`"${preset.name}" 쉐입을 추가했어요.`)
      } catch (err) {
        toast(err instanceof Error ? err.message : '쉐입을 추가하지 못했어요.')
      }
    },
    [remember]
  )

  const handleToggleRandOption = useCallback(
    (key: RandomOptionKey, label: string, checked: boolean) => {
      setRandOn((prev) => ({ ...prev, [key]: checked }))
      toast(`${label}${checked ? ': 랜덤 생성에 포함' : ': 랜덤 생성에서 제외'}`)
    },
    []
  )

  const handleChangeRatio = useCallback(
    (ratio: CanvasRatio) => {
      remember(stateRef.current)
      setState((prev) => withPrimitiveField(prev, 'ratio', ratio))
    },
    [remember]
  )

  const handleChangeSegmentCount = useCallback(
    (count: number) => {
      if (count === stateRef.current.segments.length) return
      remember(stateRef.current)
      setState((prev) => {
        const next = cloneState(prev)
        while (next.segments.length < count) {
          const last = next.segments[next.segments.length - 1]
          next.segments.push(
            seg(
              Math.max(70, Math.round(last.h * 0.8)),
              Math.round(last.rb),
              Math.round(last.rt * 0.7),
              100
            )
          )
        }
        next.segments.length = count
        next.shape = 'custom'
        return next
      })
    },
    [remember]
  )

  const handleUpdateSegment = useCallback(
    (index: number, key: keyof SegmentItem, value: number, commitHistory: boolean) => {
      if (commitHistory) remember(stateRef.current)
      setState((prev) => {
        const next = cloneState(prev)
        if (next.segments[index]) {
          next.segments[index][key] = value
        }
        next.shape = 'custom'
        return next
      })
    },
    [remember]
  )

  const handleUpdateNumberParam = useCallback(
    (
      key:
        | 'width'
        | 'merge'
        | 'overlap'
        | 'soft'
        | 'scale'
        | 'rotation'
        | 'warp'
        | 'direction'
        | 'flow'
        | 'shift'
        | 'contour'
        | 'rim'
        | 'bgAngle'
        | 'grain'
        | 'speed'
        | 'metal'
        | 'vivid',
      value: number,
      commitHistory: boolean
    ) => {
      if (commitHistory) remember(stateRef.current)
      setState((prev) => withPrimitiveField(prev, key, value))
    },
    [remember]
  )

  const handleToggleMetaball = useCallback(
    (checked: boolean) => {
      remember(stateRef.current)
      setState((prev) => withPrimitiveField(prev, 'metaball', checked))
    },
    [remember]
  )

  const handleToggleAnimate = useCallback(
    (checked: boolean) => {
      remember(stateRef.current)
      setState((prev) => withPrimitiveField(prev, 'animate', checked))
    },
    [remember]
  )

  const handleSelectGradientPreset = useCallback(
    (g: GradientPreset) => {
      remember(stateRef.current)
      setState((prev) => ({
        ...cloneState(prev),
        grad: g.id,
        colors: [...g.c, g.rim],
        bgA: g.bgA,
        bgB: g.bgB,
        bgAngle: g.bgAngle ?? 0,
        direction: g.dir ?? 0,
      }))
    },
    [remember]
  )

  const handleUpdateColor = useCallback(
    (index: number, color: string, commitHistory: boolean) => {
      if (commitHistory) remember(stateRef.current)
      setState((prev) => {
        const next = cloneState(prev)
        next.colors[index] = color
        next.grad = 'custom'
        return next
      })
    },
    [remember]
  )

  const handleChangeBgMode = useCallback(
    (bgMode: BackgroundMode) => {
      remember(stateRef.current)
      setState((prev) => withPrimitiveField(prev, 'bgMode', bgMode))
    },
    [remember]
  )

  const handleUpdateBgColor = useCallback(
    (key: 'bgA' | 'bgB', color: string, commitHistory: boolean) => {
      if (commitHistory) remember(stateRef.current)
      setState((prev) => withPrimitiveField(prev, key, color))
    },
    [remember]
  )

  const handleRibbonLayerChange = useCallback((patch: Partial<RibbonLayerConfig>) => {
    setRibbonLayer((prev) => ({ ...prev, ...patch }))
  }, [])

  const handleSelectRibbonLetter = useCallback((letter: LetterKey) => {
    ribbonUploadRef.current = null
    if (keepRef.current) keepRef.current = { ...keepRef.current, ribbonUpload: null }
    setUploadedRibbonFileName(null)
    setRibbonLayer((prev) => ({ ...prev, source: { kind: 'letter', letter } }))
  }, [])

  const handleSelectRibbonFile = useCallback((file: File) => {
    if (uploadedRibbonUrlRef.current) URL.revokeObjectURL(uploadedRibbonUrlRef.current)
    const url = URL.createObjectURL(file)
    uploadedRibbonUrlRef.current = url
    ribbonUploadRef.current = { blob: file, fileName: file.name }
    if (keepRef.current) keepRef.current = { ...keepRef.current, ribbonUpload: null }
    setUploadedRibbonFileName(file.name)
    setRibbonLayer((prev) => ({ ...prev, source: { kind: 'upload', assetUrl: url } }))
  }, [])

  const handleAddImageLayer = useCallback(async (file: File) => {
    const url = URL.createObjectURL(file)
    imageLayerUrlsRef.current.add(url)
    const naturalWidth = await readImageNaturalWidth(url)
    const { width, height } = resolveStageSize(stateRef.current.ratio)
    const newLayer = createImageLayer(
      url,
      naturalWidth ? { naturalWidth, stageShortSide: Math.min(width, height) } : undefined
    )
    setOverlayLayers((prev) => [newLayer, ...prev])
    setSelectedOverlayLayerId(newLayer.id)
  }, [])

  const handleAddTextLayer = useCallback(() => {
    const newLayer = createTextLayer()
    setOverlayLayers((prev) => [newLayer, ...prev])
    setSelectedOverlayLayerId(newLayer.id)
  }, [])

  const handleRemoveOverlayLayer = useCallback((id: string) => {
    setOverlayLayers((prev) => {
      const target = prev.find((l) => l.id === id)
      if (target && target.type === 'image' && imageLayerUrlsRef.current.has(target.assetUrl)) {
        URL.revokeObjectURL(target.assetUrl)
        imageLayerUrlsRef.current.delete(target.assetUrl)
      }
      return removeImageLayer(prev, id)
    })
    setSelectedOverlayLayerId((prev) => deselectIfRemoved(prev, id))
  }, [])

  const handleMoveOverlayLayer = useCallback((id: string, direction: 'up' | 'down') => {
    setOverlayLayers((prev) => moveImageLayer(prev, id, direction))
  }, [])

  /** 제작 탭 전체 값을 저장 형식과 파일로 모은다(`PresetPanel`이 저장 직전에 부른다). */
  const getStudioSave = async () =>
    buildStudioEngineState({
      engineMode,
      shape: state,
      customPresets,
      customSources: customSourcesRef.current,
      ribbonLayer,
      ribbonUpload: ribbonLayer.source.kind === 'upload' ? ribbonUploadRef.current : null,
      logo3d,
      randOn,
      exportSize,
      videoSize,
      keep: keepRef.current,
    })

  /** v2 프리셋의 제작 탭 값을 화면에 적용한다. 사용자 쉐입은 원본에서 마스크를 다시 만든다. */
  const applyLoadedStudio = useCallback(async (loaded: LoadedStudio, newStageRatio: StageRatio) => {
    const nextCustom: GlyphPreset[] = []
    const nextGlyphs: Record<string, GlyphDefinition> = { ...BUILTIN_GLYPHS }
    const nextSources: Record<string, Blob> = {}
    // 받지 못한 쉐입의 번호도 센다 — 새 쉐입이 «유지» 항목과 같은 키를 쓰지 않게 한다.
    const maxIndex = Math.max(0, ...loaded.customShapes.map((c) => Number(c.key.replace('custom', '')) || 0))
    const keep: StudioKeep = { ...loaded.keep, shapes: [...loaded.keep.shapes] }
    for (const c of loaded.customShapes) {
      if (!c.file) continue
      try {
        const { iw, ih, mask } = await buildShapeMask(c.file)
        nextCustom.push({ id: `glyph-${c.key}`, name: c.name, glyph: c.key, width: c.width })
        nextGlyphs[c.key] = { box: [0, 0, iw, ih], mask }
        nextSources[c.key] = c.file
      } catch {
        keep.shapes.push({ key: c.key, name: c.name, width: c.width, ext: extOfBlob(c.file, c.name) })
        toast(`"${c.name}" 쉐입을 불러오지 못했어요. 원본 파일을 읽지 못해 건너뛰었어요. 쉐입을 다시 추가해 주세요.`)
      }
    }
    keepRef.current = keep
    customCountRef.current = Math.max(customCountRef.current, maxIndex)
    customSourcesRef.current = nextSources
    customPresetsRef.current = nextCustom
    setCustomPresets(nextCustom)
    setGlyphsMap(nextGlyphs)

    const shape = cloneState(loaded.shape) as Omit<ShapeStudioState, 'ratio'>
    if (shape.glyph && shape.glyph.startsWith('custom') && !nextGlyphs[shape.glyph]) {
      // 마스크를 만들지 못한 쉐입을 가리키지 않게 기본 쉐입으로 되돌린다.
      const base = cloneState(INITIAL_STATE)
      Object.assign(shape, {
        shape: base.shape,
        glyph: base.glyph,
        segments: base.segments,
        width: base.width,
        overlap: base.overlap,
        metaball: base.metaball,
        merge: base.merge,
        soft: base.soft,
      })
    }
    setState({ ...shape, version: 2, ratio: newStageRatio })

    if (uploadedRibbonUrlRef.current) {
      URL.revokeObjectURL(uploadedRibbonUrlRef.current)
      uploadedRibbonUrlRef.current = null
    }
    if (loaded.ribbon.source.kind === 'upload' && loaded.ribbonUpload) {
      const url = URL.createObjectURL(loaded.ribbonUpload.blob)
      uploadedRibbonUrlRef.current = url
      ribbonUploadRef.current = loaded.ribbonUpload
      setUploadedRibbonFileName(loaded.ribbonUpload.fileName)
      setRibbonLayer({ ...loaded.ribbon, source: { kind: 'upload', assetUrl: url } })
    } else {
      ribbonUploadRef.current = null
      setUploadedRibbonFileName(null)
      setRibbonLayer(loaded.ribbon)
    }
    setLogo3d(loaded.logo3d)
    setRandOn({ ...loaded.randOn })
    setExportSize(loaded.exportSize)
    setVideoSize(loaded.videoSize)
    setEngineMode(loaded.engineMode)
  }, [])

  const handleLoadPreset = useCallback(
    async (newStageRatio: StageRatio, newLayers: OverlayLayerConfig[], engine: AnyLoadedEngine | null) => {
      remember(stateRef.current)
      if (engine?.mode === 'studio') {
        await applyLoadedStudio(engine, newStageRatio)
      } else {
        // v1: 3D 설정이 든 프리셋이면 모드를 3D로 바꾸고 값을 되살린다. 설정이 없으면 모드·3D 값은 그대로 둔다.
        keepRef.current = engine?.keepSvg ? { shapes: [], ribbonUpload: null, svg: engine.keepSvg } : null
        if (engine) {
          setEngineMode(engine.mode)
          setLogo3d(engine.scene)
        }
        setState((prev) => ({ ...cloneState(prev), ratio: newStageRatio }))
      }
      setOverlayLayers((prev) => {
        prev.forEach((l) => {
          if (l.type === 'image' && imageLayerUrlsRef.current.has(l.assetUrl)) {
            URL.revokeObjectURL(l.assetUrl)
            imageLayerUrlsRef.current.delete(l.assetUrl)
          }
        })
        return newLayers
      })
      setSelectedOverlayLayerId(null)
    },
    [remember, applyLoadedStudio]
  )

  const handleImageLayerChange = useCallback((id: string, patch: Partial<ImageLayerConfig>) => {
    setOverlayLayers((prev) =>
      prev.map((l) => (l.id === id && l.type === 'image' ? { ...l, ...patch } : l))
    )
  }, [])

  const handleTextLayerChange = useCallback((id: string, patch: Partial<TextLayerConfig>) => {
    setOverlayLayers((prev) =>
      prev.map((l) => (l.id === id && l.type === 'text' ? { ...l, ...patch } : l))
    )
  }, [])

  const handleReplaceImageLayerAsset = useCallback(async (id: string, file: File) => {
    const url = URL.createObjectURL(file)
    imageLayerUrlsRef.current.add(url)
    const naturalWidth = await readImageNaturalWidth(url)
    const { width, height } = resolveStageSize(stateRef.current.ratio)
    const widthPct = naturalWidth
      ? computeInitialImageWidthPct({ naturalWidth, stageShortSide: Math.min(width, height) })
      : null
    setOverlayLayers((prev) =>
      prev.map((l) => {
        if (l.id !== id || l.type !== 'image') return l
        if (imageLayerUrlsRef.current.has(l.assetUrl)) {
          URL.revokeObjectURL(l.assetUrl)
          imageLayerUrlsRef.current.delete(l.assetUrl)
        }
        return { ...l, assetUrl: url, ...(widthPct !== null ? { widthPct } : {}) }
      })
    )
  }, [])

  const handleLogo3dChange = useCallback((patch: Partial<Logo3DSceneState>) => {
    setLogo3d((prev) => applyLogo3DPatch(prev, patch))
  }, [])

  // 팔레트를 누르면 틀·타일과 함께 공유 배경 색·각도도 바뀐다(Shape의 그라데이션 프리셋과 같은 동작, 배경 방식은 그대로).
  const handleSelectLogo3dPalette = useCallback(
    (p: Logo3DPalette) => {
      remember(stateRef.current)
      setLogo3d((prev) => applyLogo3DPatch(prev, paletteScenePatch(p)))
      setState((prev) => ({ ...cloneState(prev), ...paletteStagePatch(p) }))
    },
    [remember]
  )

  const handleLogo3dParamChange = useCallback((key: keyof Logo3DParams, value: number) => {
    setLogo3d((prev) => ({ ...prev, params: { ...prev.params, [key]: value } }))
  }, [])

  const handleLogo3dRotate = useCallback((rotX: number, rotY: number) => {
    setLogo3d((prev) => ({ ...prev, rotX, rotY }))
  }, [])

  const handleLogo3dZoom = useCallback((zoom: number) => {
    setLogo3d((prev) => ({ ...prev, zoom }))
  }, [])

  const { loadSvgFile } = outline3d
  const handleLogo3dSvgFile = useCallback(
    async (file: File) => {
      setLogo3d((prev) => ({ ...prev, source: 'svg' }))
      const loaded = await loadSvgFile(file)
      if (loaded) setLogo3d((prev) => ({ ...prev, svgText: loaded.text, svgName: loaded.name }))
    },
    [loadSvgFile]
  )

  // 동영상 녹화 상태·버튼 글자는 Shape·Ribbon·3D 뷰포트가 같은 자리로 올린다.
  const handleVideoRecordingChange = (recording: boolean, label: string) => {
    setVideoRecording(recording)
    setVideoButtonLabel(label)
  }

  // PNG 저장은 활성 모드의 뷰포트가 에셋 Export 크기·Canvas 비율로 저장한다.
  const handleExportPng = () => {
    if (is3d) void logo3dViewportRef.current?.exportPngFile(exportSize)
    else void viewportRef.current?.exportPng(exportSize)
  }

  const handleShapeFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    await handleAddShapeFile(f)
  }

  return (
    <div className="flex w-full h-[calc(100dvh-64px)] flex-col overflow-hidden bg-[#eceeea] text-[#1e2322]">
      <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-[#e0e4df] bg-[#f8f9f6] px-6">
        <div className="flex items-center gap-2.5">
          <div className="grid h-[30px] w-[30px] place-items-center rounded-[9px] border border-[#a9bd8e] bg-[#d5edac]">
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M7 3h10l-1 6c-1 2-1 3 0 5l1 7H7l1-7c1-2 1-3 0-5Z"
                fill="none"
                stroke="#405735"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div>
            <b className="text-base tracking-[-0.5px] whitespace-nowrap">Shape Studio</b>
            <small className="hidden text-[10px] tracking-[0.4px] text-[#7f8582] sm:block whitespace-nowrap">
              {engineMode === 'shape'
                ? 'Segment gradient generator · v2'
                : engineMode === 'ribbon'
                  ? '2D Ribbon curve generator · v2'
                  : '3D logo generator'}
            </small>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="mr-2 hidden items-center text-[11px] text-[#657260] md:inline-flex whitespace-nowrap">
            <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-[#86a854]" />
            {statusText}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleReset}
            className="hidden border-[#e0e4df] bg-white text-xs text-[#1e2322] hover:bg-[#e8ece4] sm:inline-flex whitespace-nowrap"
          >
            초기화
          </Button>
          {supports.randomize && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRandomizeActiveMode}
              className="border-[#c3db9f] bg-[#d5edac] text-xs text-[#1e2322] hover:bg-[#c8e39c] whitespace-nowrap"
            >
              {engineMode === 'shape' ? '랜덤 생성' : '전체 무작위'}
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            disabled={exportBusy}
            onClick={handleExportPng}
            className="bg-[#1e2322] text-xs text-white hover:bg-[#40483f] whitespace-nowrap"
          >
            PNG 저장
          </Button>
        </div>
      </header>

      <main className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {engineMode === '3d' ? (
          // 3D 모드에서는 Shape 뷰포트를 내리고 3D 뷰포트를 올린다. 3D 뷰포트가 내려갈 때 렌더러·형상을 dispose한다.
          <Logo3DViewport
            ref={logo3dViewportRef}
            geometry={outline3d.geometry}
            frameColor={logo3d.frameColor}
            tileColor={logo3d.tileColor}
            rotX={logo3d.rotX}
            rotY={logo3d.rotY}
            rotZ={logo3d.rotZ}
            zoom={logo3d.zoom}
            view={logo3d.view}
            {...studioStageProps(state)}
            overlayLayers={overlayLayers}
            fileLabel={
              logo3d.source === 'svg'
                ? logo3d.svgName
                  ? logo3d.svgName.replace(/\.svg$/i, '')
                  : DEFAULT_LOGO_SVG_LABEL
                : logo3d.text
            }
            loading={outline3d.loading}
            onExportBusyChange={setExportBusy}
            onVideoRecordingChange={handleVideoRecordingChange}
            onRotate={handleLogo3dRotate}
            onZoom={handleLogo3dZoom}
            canUndo={history.length > 0}
            onUndo={handleUndo}
          />
        ) : (
          <ShapeStudioViewport
            ref={viewportRef}
            engineMode={engineMode}
            state={state}
            ribbonLayer={ribbonLayer}
            overlayLayers={overlayLayers}
            glyphsMap={glyphsMap}
            canUndo={history.length > 0}
            onUndo={handleUndo}
            onDropShapeFile={(file) => {
              if (engineModeRef.current === 'ribbon') {
                handleSelectRibbonFile(file)
              } else {
                void handleAddShapeFile(file)
              }
            }}
            onStatusChange={setStatusText}
            onExportBusyChange={setExportBusy}
            onVideoRecordingChange={handleVideoRecordingChange}
          />
        )}

        <ShapeStudioPanel
          viewportRef={is3d ? logo3dViewportRef : viewportRef}
          engineMode={engineMode}
          onChangeEngineMode={setEngineMode}
          logo3d={{
            state: logo3d,
            error: outline3d.error,
            warnings: outline3d.warnings,
            loading: outline3d.loading,
            onChange: handleLogo3dChange,
            onSelectPalette: handleSelectLogo3dPalette,
            onParamChange: handleLogo3dParamChange,
            onSvgFile: handleLogo3dSvgFile,
            onResetZoom: () => handleLogo3dZoom(DEFAULT_LOGO3D_SCENE.zoom),
          }}
          state={state}
          presets={allPresets}
          glyphsMap={glyphsMap}
          randOn={randOn}
          ribbonLayer={ribbonLayer}
          uploadedRibbonFileName={uploadedRibbonFileName}
          overlayLayers={overlayLayers}
          selectedOverlayLayerId={selectedOverlayLayerId}
          exportSize={exportSize}
          videoSize={videoSize}
          exportBusy={exportBusy}
          videoRecording={videoRecording}
          videoButtonLabel={videoButtonLabel}
          onSelectShapePreset={handleSelectShapePreset}
          onAddShapeClick={() => shapeFileInputRef.current?.click()}
          onRandomize={handleRandomizeShape}
          onToggleRandOption={handleToggleRandOption}
          onChangeRatio={handleChangeRatio}
          onChangeSegmentCount={handleChangeSegmentCount}
          onUpdateSegment={handleUpdateSegment}
          onUpdateNumberParam={handleUpdateNumberParam}
          onToggleMetaball={handleToggleMetaball}
          onToggleAnimate={handleToggleAnimate}
          onSelectGradientPreset={handleSelectGradientPreset}
          onUpdateColor={handleUpdateColor}
          onChangeBgMode={handleChangeBgMode}
          onUpdateBgColor={handleUpdateBgColor}
          onRibbonLayerChange={handleRibbonLayerChange}
          onSelectRibbonLetter={handleSelectRibbonLetter}
          onSelectRibbonFile={handleSelectRibbonFile}
          onRandomizeRibbonAll={handleRandomizeRibbonAll}
          onSelectOverlayLayer={setSelectedOverlayLayerId}
          onAddImageLayer={handleAddImageLayer}
          onAddTextLayer={handleAddTextLayer}
          onRemoveOverlayLayer={handleRemoveOverlayLayer}
          onMoveOverlayLayer={handleMoveOverlayLayer}
          onImageLayerChange={handleImageLayerChange}
          onTextLayerChange={handleTextLayerChange}
          onReplaceImageLayerAsset={handleReplaceImageLayerAsset}
          getStudioSave={getStudioSave}
          onLoadPreset={handleLoadPreset}
          onChangeExportSize={setExportSize}
          onExportPng={handleExportPng}
          onChangeVideoSize={setVideoSize}
          onExportVideo={() => void (is3d ? logo3dViewportRef : viewportRef).current?.recordVideo(videoSize)}
          onCancelVideo={() => (is3d ? logo3dViewportRef : viewportRef).current?.cancelVideo()}
        />
      </main>

      <input
        ref={shapeFileInputRef}
        type="file"
        accept=".png,.svg,image/png,image/svg+xml"
        onChange={handleShapeFileInputChange}
        className="hidden"
      />
    </div>
  )
}
