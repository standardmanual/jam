import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getAdminUser, requireAdminRead } from '@/lib/admin/auth'
import { APPLY_GENERATED_IMAGE_BUCKET, MAX_APPLY_IMAGE_BYTES } from '@/lib/admin/applyGeneratedImageConstants'
import { isSafePresetPathSegment } from '@/lib/admin/presetStoragePath'
import {
  isPresetTargetType,
  serializePresetLayers,
  toAssetPresetSummary,
  type AssetPresetSummaryRow,
  type OverlayLayerConfig,
  type PresetTargetType,
  type StageRatio,
} from '@/lib/asset-generator'
import { isStoredAssetUrl, validatePresetLayers } from '@/lib/asset-generator/presetValidate'
import {
  ENGINE_SVG_FILE_NAME,
  RIBBON_SOURCE_FILE_BASE,
  SHAPE_SOURCE_FILE_PREFIX,
  parseEngineStateInput,
  validateEngineState,
  type AnyEngineState,
} from '@/lib/asset-generator/engineState'
import type { Json } from '@/types/database.generated'

/**
 * 에셋 제너레이터 — 프리셋 목록/저장 API (티켓 20260924_2159)
 *
 * `shader-lab`의 컴포지션 API(`/api/admin/shader-lab/compositions`) 관례를 참고하되 별도
 * 테이블·별도 라우트로 둔다. 이미지 원본은 FormData로 함께 받아 저장소(`images` 버킷)의
 * `asset-generator/presets/{presetId}/{layerId}.{png|svg}` 경로에 올린다(적용 도구
 * `applyGeneratedImage.ts`와 같은 버킷·업로드 방식, 참고만 하고 그 함수는 재사용하지 않는다 —
 * 그 함수는 대상 테이블이 badges/missions/item_books 셋으로 고정돼 있어 이 용도에 맞지 않는다).
 *
 * 저장(POST)은 신규 생성과 덮어쓰기를 함께 처리한다 — 바디에 `id`가 있으면 그 프리셋을
 * 덮어쓰고, 없으면 새로 만든다(화면의 확인 단계는 PresetPanel.tsx가 처리한다).
 *
 * 이미지 레이어의 `assetUrl`이 이미 `http(s)://`로 시작하면(불러온 프리셋을 이미지를 바꾸지
 * 않고 다시 저장하는 경우) 다시 업로드하지 않고 그대로 둔다 — 그 값이 아니면(blob URL 등)
 * 같은 레이어 id의 파일 필드(`image_{layerId}`)가 요청에 있어야 한다.
 *
 * 모드별 설정값(티켓 20261103_1736): 폼 필드 `engineState`(JSON 문자열)가 있으면 검증해 `engine_state`
 * 칸에 저장하고, 없으면 null로 비운다(덮어쓸 때도 마찬가지 — 지금 모드의 설정만 남긴다). 3D의 올린 SVG는
 * 폼 파일 필드 `engineSvg`로 받아 `asset-generator/presets/{presetId}/engine-3d.svg`에 올리고
 * `state.svgUrl`에 그 주소만 담는다(행에 큰 문자열을 넣지 않는다). 파일이 없으면 svgUrl·svgName을 뺀다.
 *
 * 제작 탭 전체 값(티켓 20261130_1530): v2 `mode: 'studio'`면 3D SVG는 `state.logo3d`에, 리본 업로드 스탬프는 `ribbonSource`
 * 파일 필드로 `ribbon-source.{png|svg}`에, 사용자 쉐입 원본은 `shapeSource_{글리프 키}` 필드로 `shape-{키}.{png|svg}`에 올리고
 * 각 주소(`url`)만 담는다. 클라이언트가 보낸 주소는 항상 버리고 업로드 결과로 덮는다 — 파일이 없으면 주소 없이 저장한다
 * (화면은 다시 저장할 때 원문 파일을 항상 다시 보낸다). 덮어쓸 때 더는 쓰지 않는 저장소 파일(예: 지운 사용자 쉐입)은 남는다 —
 * 프리셋 삭제 API가 폴더 전체를 지우므로 따로 정리하지 않는다.
 */

const MAX_NAME_LENGTH = 60
const VALID_STAGE_RATIOS: StageRatio[] = ['1:1', '4:5', '9:16', '16:9']

// DB·스토리지 오류 원문은 응답에 싣지 않고 로그에만 남긴다(티켓 20260926_1602). 현상 → 원인 → 해결책 순서.
const LIST_ERROR_MESSAGE = '프리셋 목록을 불러오지 못했어요. 서버에서 조회 중 오류가 났어요. 잠시 뒤 다시 시도해 주세요.'
const FIND_ERROR_MESSAGE = '프리셋을 확인하지 못했어요. 서버에서 조회 중 오류가 났어요. 잠시 뒤 다시 시도해 주세요.'
const UPLOAD_ERROR_MESSAGE = '이미지를 올리지 못했어요. 서버에서 업로드 중 오류가 났어요. 잠시 뒤 다시 시도해 주세요.'
const SAVE_ERROR_MESSAGE = '프리셋을 저장하지 못했어요. 서버에서 저장 중 오류가 났어요. 잠시 뒤 다시 시도해 주세요.'

/**
 * `targetType` 쿼리 파라미터가 있으면 그 유형으로 목록을 필터링한다(프리셋 저장 화면이
 * "현재 작업 중인 콘텐츠 유형"으로 불러오기 목록을 좁히는 데 쓴다, 티켓 20260925_1405).
 * 생략하면 필터 없이 전체를 돌려준다.
 */
export async function GET(req: NextRequest) {
  const denied = await requireAdminRead(req)
  if (denied) return denied

  const targetTypeParam = req.nextUrl.searchParams.get('targetType')
  if (targetTypeParam !== null && !isPresetTargetType(targetTypeParam)) {
    return NextResponse.json({ error: '대상 유형이 올바르지 않습니다.' }, { status: 400 })
  }

  const supabase = createServiceClient()
  let query = supabase
    .from('asset_presets')
    .select('id, name, stage_ratio, created_at, updated_at')
    .order('updated_at', { ascending: false })
  if (targetTypeParam !== null) query = query.eq('target_type', targetTypeParam)

  const { data, error } = await query
  if (error) {
    console.error('[presets 목록 조회 오류]', error)
    return NextResponse.json({ error: LIST_ERROR_MESSAGE }, { status: 500 })
  }

  const presets = ((data ?? []) as AssetPresetSummaryRow[]).map(toAssetPresetSummary)
  return NextResponse.json({ presets })
}

export async function POST(req: NextRequest) {
  const admin = await getAdminUser()
  if (!admin) return NextResponse.json({ error: '권한이 없습니다.' }, { status: 403 })

  let form: FormData
  try {
    form = await req.formData()
  } catch {
    return NextResponse.json({ error: '요청 형식이 올바르지 않습니다.' }, { status: 400 })
  }

  const name = typeof form.get('name') === 'string' ? String(form.get('name')).trim() : ''
  if (!name) return NextResponse.json({ error: '이름을 입력하세요.' }, { status: 400 })
  if (name.length > MAX_NAME_LENGTH) {
    return NextResponse.json({ error: `이름은 ${MAX_NAME_LENGTH}자 이하로 입력하세요.` }, { status: 400 })
  }

  const stageRatio = String(form.get('stageRatio') ?? '')
  if (!VALID_STAGE_RATIOS.includes(stageRatio as StageRatio)) {
    return NextResponse.json({ error: '스테이지 비율이 올바르지 않습니다.' }, { status: 400 })
  }

  const targetTypeRaw = form.get('targetType')
  if (!isPresetTargetType(targetTypeRaw)) {
    return NextResponse.json({ error: '대상 유형이 올바르지 않습니다.' }, { status: 400 })
  }
  const targetType: PresetTargetType = targetTypeRaw

  const existingIdRaw = form.get('id')
  const existingId = typeof existingIdRaw === 'string' && existingIdRaw.trim() ? existingIdRaw.trim() : null
  // 스토리지 경로에 들어가는 값이라 형식을 제한한다(티켓 20260926_0201). 파일을 쓰기 전에 거절한다.
  if (existingId !== null && !isSafePresetPathSegment(existingId)) {
    return NextResponse.json({ error: '프리셋 ID 형식이 올바르지 않습니다.' }, { status: 400 })
  }

  let layers: OverlayLayerConfig[]
  try {
    const parsed = JSON.parse(String(form.get('layers') ?? '[]'))
    if (!Array.isArray(parsed)) throw new Error('layers는 배열이어야 합니다.')
    // 원소가 null·숫자·문자열·배열이면 아래 `layer.type` 접근이 던져 500이 된다(티켓 20260926_1456).
    if (!parsed.every((layer) => typeof layer === 'object' && layer !== null && !Array.isArray(layer))) {
      throw new Error('layers의 원소는 객체여야 합니다.')
    }
    layers = parsed as OverlayLayerConfig[]
  } catch {
    return NextResponse.json({ error: '레이어 데이터가 올바르지 않습니다.' }, { status: 400 })
  }

  // 오버레이 색 형식·이미지 주소 호스트·오버레이 켜짐+색 없음은 저장 전에 거절한다(티켓 20261007_1602).
  const layerError = validatePresetLayers(layers)
  if (layerError) return NextResponse.json({ error: layerError }, { status: 400 })

  // 모드별 설정값도 파일을 쓰기 전에 검증한다. 필드가 없으면 설정 없음(null).
  const engineStateRaw = form.get('engineState')
  let engineState: AnyEngineState | null = null
  if (typeof engineStateRaw === 'string' && engineStateRaw.trim() !== '') {
    const parsedEngine = parseEngineStateInput(engineStateRaw)
    if (!parsedEngine.ok) return NextResponse.json({ error: parsedEngine.message }, { status: 400 })
    engineState = parsedEngine.value
  }
  const optionalFile = (field: string): File | null => {
    const v = form.get(field)
    return engineState && v instanceof File && v.size > 0 ? v : null
  }
  const engineSvg = optionalFile('engineSvg')
  const ribbonSource = optionalFile('ribbonSource')
  const shapeSources: { key: string; file: File }[] =
    engineState?.mode === 'studio'
      ? engineState.state.customShapes.flatMap((c) => {
          const file = optionalFile(`shapeSource_${c.key}`)
          return file ? [{ key: c.key, file }] : []
        })
      : []
  for (const file of [engineSvg, ribbonSource, ...shapeSources.map((x) => x.file)]) {
    if (file && file.size > MAX_APPLY_IMAGE_BYTES) {
      return NextResponse.json(
        { error: `올린 파일이 너무 큽니다(${(file.size / 1024 / 1024).toFixed(1)}MB). 5MB 이하만 저장할 수 있습니다.` },
        { status: 400 }
      )
    }
  }
  // 경로에 들어가는 글리프 키도 업로드 전에 검사한다.
  if (shapeSources.some((x) => !isSafePresetPathSegment(x.key))) {
    return NextResponse.json({ error: '쉐입 키 형식이 올바르지 않습니다.' }, { status: 400 })
  }

  // 이미지 레이어의 id도 경로에 들어간다. 업로드 전에 전부 검사해 일부만 올라가는 일을 막는다.
  if (layers.some((layer) => layer.type === 'image' && !isSafePresetPathSegment(layer.id))) {
    return NextResponse.json({ error: '레이어 ID 형식이 올바르지 않습니다.' }, { status: 400 })
  }

  const presetId = existingId ?? crypto.randomUUID()
  const supabase = createServiceClient()

  // 덮어쓰기는 대상이 있는지 먼저 확인한다 — 없는 id면 404이고, 업로드(upsert)보다 앞서야
  // 스토리지에 파일이 남지 않는다(티켓 20260926_0201).
  // `keep` 항목이 옮겨 올 기존 설정(덮어쓰기에서만). 행의 값은 검증을 다시 거쳐 알려진 필드와 허용 호스트의 주소만 쓴다.
  let priorEngine: AnyEngineState | null = null
  if (existingId) {
    const { data: existing, error: findErr } = await supabase
      .from('asset_presets')
      .select('id, engine_state')
      .eq('id', existingId)
      .maybeSingle()
    if (findErr) {
      console.error('[presets 저장 대상 조회 오류]', findErr)
      return NextResponse.json({ error: FIND_ERROR_MESSAGE }, { status: 500 })
    }
    if (!existing) return NextResponse.json({ error: '프리셋을 찾을 수 없습니다.' }, { status: 404 })
    const prior = existing.engine_state == null ? null : validateEngineState(existing.engine_state)
    priorEngine = prior?.ok ? prior.value : null
  }
  const priorLogo3d = priorEngine ? (priorEngine.mode === '3d' ? priorEngine.state : priorEngine.state.logo3d) : null
  const priorStudio = priorEngine?.mode === 'studio' ? priorEngine.state : null
  /** 3D SVG를 못 받은 채 저장하는 경우: 새 파일이 없으면 기존 행의 주소·이름을 옮긴다. */
  const keepPriorSvg = (target: { svgUrl?: string; svgName?: string }, requested: { keep?: true; svgName?: string }) => {
    if (!requested.keep || engineSvg || !priorLogo3d?.svgUrl) return
    target.svgUrl = priorLogo3d.svgUrl
    const name = requested.svgName ?? priorLogo3d.svgName
    if (name) target.svgName = name
  }

  const assetUrlByLayerId: Record<string, string> = {}
  for (const overlayLayer of layers) {
    if (overlayLayer.type !== 'image') continue
    if (isStoredAssetUrl(overlayLayer.assetUrl)) continue // 이미 저장소 URL, 다시 올리지 않는다

    const file = form.get(`image_${overlayLayer.id}`)
    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: '이미지 레이어의 원본 파일이 없습니다.' }, { status: 400 })
    }
    if (file.size > MAX_APPLY_IMAGE_BYTES) {
      return NextResponse.json(
        { error: `이미지가 너무 큽니다(${(file.size / 1024 / 1024).toFixed(1)}MB). 5MB 이하만 저장할 수 있습니다.` },
        { status: 400 }
      )
    }

    const ext = file.type === 'image/svg+xml' || file.type === 'image/svg' ? 'svg' : 'png'
    const path = `asset-generator/presets/${presetId}/${overlayLayer.id}.${ext}`
    const buffer = Buffer.from(await file.arrayBuffer())
    const { error: uploadErr } = await supabase.storage
      .from(APPLY_GENERATED_IMAGE_BUCKET)
      .upload(path, buffer, { contentType: file.type || 'application/octet-stream', upsert: true })
    if (uploadErr) {
      console.error('[presets 이미지 업로드 오류]', uploadErr)
      return NextResponse.json({ error: UPLOAD_ERROR_MESSAGE }, { status: 500 })
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from(APPLY_GENERATED_IMAGE_BUCKET).getPublicUrl(path)
    assetUrlByLayerId[overlayLayer.id] = publicUrl
  }

  // 올린 파일은 저장소에 올리고 주소만 state에 담는다. 클라이언트가 보낸 주소는 항상 버린다.
  const uploadEngineFile = async (fileName: string, file: File, contentType: string): Promise<string | null> => {
    const path = `asset-generator/presets/${presetId}/${fileName}`
    const { error: uploadError } = await supabase.storage
      .from(APPLY_GENERATED_IMAGE_BUCKET)
      .upload(path, Buffer.from(await file.arrayBuffer()), { contentType, upsert: true })
    if (uploadError) {
      console.error('[presets 설정 파일 업로드 오류]', uploadError)
      return null
    }
    return supabase.storage.from(APPLY_GENERATED_IMAGE_BUCKET).getPublicUrl(path).data.publicUrl
  }
  const uploadFailed = () => NextResponse.json({ error: UPLOAD_ERROR_MESSAGE }, { status: 500 })
  const contentTypeOf = (file: File, ext: string) => (ext === 'svg' ? 'image/svg+xml' : file.type || 'image/png')

  let engineStateToSave: AnyEngineState | null = null
  if (engineState?.mode === '3d') {
    const state = { ...engineState.state }
    delete state.svgUrl
    delete state.svgName
    delete state.keep
    if (engineSvg) {
      const url = await uploadEngineFile(ENGINE_SVG_FILE_NAME, engineSvg, 'image/svg+xml')
      if (!url) return uploadFailed()
      state.svgUrl = url
      if (engineState.state.svgName) state.svgName = engineState.state.svgName
    }
    keepPriorSvg(state, engineState.state)
    engineStateToSave = { ...engineState, state }
  } else if (engineState?.mode === 'studio') {
    const src = engineState.state
    const logo3d = { ...src.logo3d }
    delete logo3d.svgUrl
    delete logo3d.svgName
    delete logo3d.keep
    if (engineSvg) {
      const url = await uploadEngineFile(ENGINE_SVG_FILE_NAME, engineSvg, 'image/svg+xml')
      if (!url) return uploadFailed()
      logo3d.svgUrl = url
      if (src.logo3d.svgName) logo3d.svgName = src.logo3d.svgName
    }
    keepPriorSvg(logo3d, src.logo3d)

    let ribbonState = src.ribbon
    if (ribbonState.source.kind === 'upload') {
      const upload = { ...ribbonState.source }
      const wantsKeep = upload.keep === true
      delete upload.url
      delete upload.keep
      const priorSource = priorStudio?.ribbon.source
      let revertToLetter = false
      if (ribbonSource) {
        const url = await uploadEngineFile(`${RIBBON_SOURCE_FILE_BASE}.${upload.ext}`, ribbonSource, contentTypeOf(ribbonSource, upload.ext))
        if (!url) return uploadFailed()
        upload.url = url
      } else if (wantsKeep) {
        if (priorSource?.kind === 'upload' && priorSource.url) {
          upload.url = priorSource.url
          upload.ext = priorSource.ext
          if (!upload.fileName && priorSource.fileName) upload.fileName = priorSource.fileName
        } else {
          revertToLetter = true // 옮길 주소가 없으면 지금처럼 글자 J로 둔다
        }
      }
      ribbonState = {
        ...ribbonState,
        source: revertToLetter ? { kind: 'letter', letter: 'J' } : upload,
      }
    }

    const customShapes = []
    for (const c of src.customShapes) {
      const { url: _dropped, keep: wantsKeep, ...rest } = c
      void _dropped
      const found = shapeSources.find((x) => x.key === c.key)
      if (found) {
        const url = await uploadEngineFile(`${SHAPE_SOURCE_FILE_PREFIX}${c.key}.${c.ext}`, found.file, contentTypeOf(found.file, c.ext))
        if (!url) return uploadFailed()
        customShapes.push({ ...rest, url })
      } else if (wantsKeep) {
        // 덮어쓰는 행에 같은 키의 주소가 있을 때만 옮긴다. 없으면 목록에서 뺀다.
        const prior = priorStudio?.customShapes.find((x) => x.key === c.key)
        if (prior?.url) customShapes.push({ ...rest, ext: prior.ext, url: prior.url })
      } else {
        customShapes.push(rest)
      }
    }
    engineStateToSave = { ...engineState, state: { ...src, logo3d, ribbon: ribbonState, customShapes } }
  }
  const engineStateJson = engineStateToSave as unknown as Json | null

  const serializedLayers = serializePresetLayers(layers, assetUrlByLayerId)

  if (existingId) {
    const { data, error } = await supabase
      .from('asset_presets')
      .update({
        name,
        target_type: targetType,
        stage_ratio: stageRatio,
        // OverlayLayerConfig[]는 인덱스 시그니처가 없어 Json에 구조적으로 대입되지 않는다 — 이
        // 컬럼 하나만 좁혀서 캐스팅한다(shader-lab compositions route.ts와 같은 이유).
        layers: serializedLayers as unknown as Json,
        engine_state: engineStateJson,
        updated_at: new Date().toISOString(),
      })
      .eq('id', existingId)
      .select('id, name, stage_ratio, created_at, updated_at')
      .single()
    if (error) {
      console.error('[presets 덮어쓰기 오류]', error)
      return NextResponse.json({ error: SAVE_ERROR_MESSAGE }, { status: 500 })
    }
    return NextResponse.json({ preset: toAssetPresetSummary(data as AssetPresetSummaryRow) })
  }

  const { data, error } = await supabase
    .from('asset_presets')
    .insert({
      id: presetId,
      name,
      target_type: targetType,
      stage_ratio: stageRatio,
      layers: serializedLayers as unknown as Json,
      engine_state: engineStateJson,
      created_by: admin.id,
    })
    .select('id, name, stage_ratio, created_at, updated_at')
    .single()
  if (error) {
    console.error('[presets 생성 오류]', error)
    return NextResponse.json({ error: SAVE_ERROR_MESSAGE }, { status: 500 })
  }

  return NextResponse.json({ preset: toAssetPresetSummary(data as AssetPresetSummaryRow) })
}
