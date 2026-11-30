'use client'

/**
 * JAM! 에셋 제너레이터 — 프리셋 저장·불러오기·삭제 (티켓 20260924_2159)
 *
 * 사용감은 `src/app/admin/shader-lab/ShaderLabSavePanel.tsx`를 참고했다(import하지 않고
 * 새로 작성 — 이 화면은 Accordion 섹션·shadcn(`components/admin/ui`)만 쓰는 규칙을 따른다).
 *
 * 저장은 신규 생성과 덮어쓰기를 한 버튼으로 처리한다: 프리셋을 불러온 적이 없으면(신규) 바로
 * 저장하고, 불러온 프리셋을 수정 중이면 `AlertDialog`로 덮어쓰기 확인을 받는다. 삭제도
 * `AlertDialog`로 확인한다(완료 조건: 덮어쓰기·삭제는 확인 단계를 둔다).
 *
 * 이미지 원본 전송(멀티파트 FormData, 판단 기록): 이미지 레이어가 여러 개일 수 있어 각 레이어를
 * `image_{layerId}` 필드로 붙이고 `layers`는 JSON 문자열로 함께 보낸다 — base64 JSON 한 덩어리로
 * 묶는 대신 기존 `applyGeneratedImage` 계열 라우트(`shader-lab/apply`, `upload-image`)와 같은
 * FormData 관례를 따랐다. 이미 저장소 URL(`http(s)://`)인 이미지 레이어(불러온 프리셋을 다시
 * 저장하는 경우)는 파일을 다시 보내지 않는다. 파일당 상한은 기존 `MAX_APPLY_IMAGE_BYTES`(5MB,
 * `applyGeneratedImage.ts`가 이미 적용 라우트에서 쓰는 값)를 그대로 재사용했다 — 프리셋
 * 하나에 이미지 레이어가 여러 개면 전체 요청 크기는 그 배수가 될 수 있지만, 개별 파일 상한을
 * 넘지 않는 한 라우트가 그대로 받아들인다(전체 요청 크기 상한은 별도로 두지 않았다).
 *
 * 대상 유형 선택(티켓 20260925_1405): `targetType`은 저장할 프리셋의 유형이자 "현재 작업 중인
 * 콘텐츠 유형"이다. 이 화면은 아직 배지 제작 화면에서만 쓰이지만(뒤 하위 티켓이 미션·컬렉션·
 * 홈피드 제작 화면을 연다), 프리셋은 유형 하나에만 속하므로(상위 티켓 20260925_1404 결정 2)
 * 저장·불러오기 단계에서 미리 유형을 고를 수 있게 뒀다. 유형을 바꾸면 불러오기 목록도 그
 * 유형으로 다시 필터링되고, 불러온 프리셋을 덮어쓰다 다른 유형으로 잘못 바꾸지 않도록
 * 활성 프리셋 선택이 풀린다.
 *
 * 제작 탭 전체 값(티켓 20261130_1530, 이전 20261103_1736): 호출부가 `getStudioSave`를 넘기면 저장 때 그 결과의
 * `engineState`(JSON)와 올릴 파일(`engineSvg`·`ribbonSource`·`shapeSource_{키}`)을 함께 보내고, 불러올 때는
 * 저장된 설정을 검증해 모드와 값을 되살린다(`resolveStudioLoad`). 깨진 설정은 무시하고 비율·레이어만 불러오며
 * 경고를 한 줄 보인다. 이 화면은 설정을 직접 만들지 않는다. `getStudioSave`가 없는 옛 화면은 비율·레이어만 저장한다.
 *
 * 불러오기와 수정(티켓 20261130_1530): 「불러오기」는 값만 가져오고(편집 상태 해제) 저장하면 새 프리셋이 된다.
 * 「수정」은 값을 가져오고 그 프리셋을 편집 상태(`editingPresetId`)로 열어, 저장하면 확인 창을 거쳐 덮어쓴다.
 */
import { useEffect, useState } from 'react'
import { IconTrash } from '@tabler/icons-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/admin/ui/alert-dialog'
import { Button } from '@/components/admin/ui/button'
import { Input } from '@/components/admin/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/admin/ui/select'
import { MAX_APPLY_IMAGE_BYTES } from '@/lib/admin/applyGeneratedImageConstants'
import {
  PRESET_TARGET_TYPES,
  PRESET_TARGET_TYPE_LABELS,
  type AssetPresetSummary,
  type ImageLayerConfig,
  type OverlayLayerConfig,
  type PresetTargetType,
  type StageRatio,
} from '@/lib/asset-generator'
import type { StudioEngineState } from '@/lib/asset-generator/engineState'
import {
  resolveStudioLoad,
  type AnyLoadedEngine,
  type StudioSaveFiles,
} from '@/app/admin/assets/studioPresetState'

const MAX_NAME_LENGTH = 60

interface PresetPanelProps {
  stageRatio: StageRatio
  overlayLayers: OverlayLayerConfig[]
  /** 제작 탭 전체 값을 저장 형식과 파일로 모아 준다. 없으면(옛 화면) 비율·레이어만 저장한다. */
  getStudioSave?: () => Promise<{ engineState: StudioEngineState; files: StudioSaveFiles }>
  onLoadPreset: (
    stageRatio: StageRatio,
    layers: OverlayLayerConfig[],
    engine: AnyLoadedEngine | null
  ) => void | Promise<void>
}

function checkFileSize(blob: Blob) {
  if (blob.size > MAX_APPLY_IMAGE_BYTES) {
    throw new Error(
      `올린 파일이 너무 커요(${(blob.size / 1024 / 1024).toFixed(1)}MB). ${MAX_APPLY_IMAGE_BYTES / 1024 / 1024}MB 이하만 저장할 수 있어요.`
    )
  }
}

async function buildSaveFormData(
  name: string,
  stageRatio: StageRatio,
  targetType: PresetTargetType,
  overlayLayers: OverlayLayerConfig[],
  presetId: string | null,
  studio: { engineState: StudioEngineState; files: StudioSaveFiles } | null = null
): Promise<FormData> {
  const form = new FormData()
  form.append('name', name)
  form.append('stageRatio', stageRatio)
  form.append('targetType', targetType)
  if (presetId) form.append('id', presetId)

  const imageLayers = overlayLayers.filter((l): l is ImageLayerConfig => l.type === 'image')
  for (const imageLayer of imageLayers) {
    if (!imageLayer.assetUrl.startsWith('blob:')) continue // 이미 저장소 URL, 다시 올리지 않는다
    const response = await fetch(imageLayer.assetUrl)
    const blob = await response.blob()
    if (blob.size > MAX_APPLY_IMAGE_BYTES) {
      throw new Error(
        `이미지가 너무 커요(${(blob.size / 1024 / 1024).toFixed(1)}MB). ${MAX_APPLY_IMAGE_BYTES / 1024 / 1024}MB 이하만 저장할 수 있어요.`
      )
    }
    form.append(`image_${imageLayer.id}`, blob, imageLayer.id)
  }

  form.append('layers', JSON.stringify(overlayLayers))

  if (studio) {
    form.append('engineState', JSON.stringify(studio.engineState))
    const { files } = studio
    if (files.engineSvg) {
      checkFileSize(files.engineSvg)
      form.append('engineSvg', files.engineSvg, 'engine-3d.svg')
    }
    if (files.ribbonSource) {
      checkFileSize(files.ribbonSource)
      form.append('ribbonSource', files.ribbonSource, 'ribbon-source')
    }
    for (const [key, blob] of Object.entries(files.shapeSources)) {
      checkFileSize(blob)
      form.append(`shapeSource_${key}`, blob, key)
    }
  }
  return form
}

export default function PresetPanel({ stageRatio, overlayLayers, getStudioSave, onLoadPreset }: PresetPanelProps) {
  // AlertDialog(Radix Portal)는 기본적으로 document.body에 렌더링되는데, shadcn 어드민 테마
  // 실값은 [data-admin-theme] 스코프 안에만 존재한다 — 포털 컨테이너를 그 스코프 노드로
  // 지정한다(ItemBookForm.tsx·ShaderLabSavePanel.tsx와 동일 패턴, 20260826_018).
  const [themeContainer] = useState<HTMLElement | null>(() =>
    typeof document === 'undefined' ? null : document.querySelector<HTMLElement>('[data-admin-theme]')
  )
  const [presets, setPresets] = useState<AssetPresetSummary[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // 불러오기는 됐지만 일부(3D 설정·올린 SVG)를 되살리지 못했을 때의 안내(오류가 아니라 경고).
  const [warning, setWarning] = useState<string | null>(null)
  // 저장 성공 뒤 보이는 짧은 완료 문구.
  const [notice, setNotice] = useState<string | null>(null)
  const [name, setName] = useState('')
  // 저장할 대상 유형이자 "현재 작업 중인 콘텐츠 유형"이기도 하다 — 불러오기 목록을 이 값으로
  // 필터링한다(티켓 20260925_1405). 기본값 'badge'는 지금 이 화면을 쓰는 유일한 제작 경로다.
  const [targetType, setTargetType] = useState<PresetTargetType>('badge')
  // 수정으로 연 프리셋. 있으면 저장이 그 프리셋을 덮어쓴다(불러오기는 이 값을 비운다).
  const [editingPresetId, setEditingPresetId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [loadingId, setLoadingId] = useState<string | null>(null)
  const [loadingKind, setLoadingKind] = useState<'load' | 'edit'>('load')
  const [confirmOverwriteOpen, setConfirmOverwriteOpen] = useState(false)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  async function loadList(forTargetType: PresetTargetType) {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/admin/asset-generator/presets?targetType=${forTargetType}`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? '목록을 불러오지 못했어요.')
      setPresets(data.presets ?? [])
    } catch (e) {
      setError(e instanceof Error ? e.message : '목록을 불러오지 못했어요.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    // 이펙트 본문에서 곧바로 setState를 동기 호출하면 react-hooks/set-state-in-effect에
    // 걸려 마이크로태스크로 지연한다(ShaderLabSavePanel.tsx와 동일 패턴). targetType이 바뀔
    // 때마다 다시 불러와 "현재 작업 중인 콘텐츠 유형"으로 목록을 필터링한다(티켓 20260925_1405).
    Promise.resolve().then(() => loadList(targetType))
  }, [targetType])

  // 대상 유형을 바꾸면 불러온 프리셋(다른 유형)을 덮어쓰지 않도록 활성 프리셋 선택을 푼다 —
  // 이름·레이어 구성은 그대로 둬 다른 유형으로 새로 저장하는 것도 가능하게 한다.
  function handleTargetTypeChange(value: PresetTargetType) {
    setTargetType(value)
    setEditingPresetId(null)
  }

  async function saveOrOverwrite(presetId: string | null) {
    setSaving(true)
    setError(null)
    setNotice(null)
    try {
      const studio = getStudioSave ? await getStudioSave() : null
      const form = await buildSaveFormData(name.trim(), stageRatio, targetType, overlayLayers, presetId, studio)
      const res = await fetch('/api/admin/asset-generator/presets', { method: 'POST', body: form })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? '저장에 실패했어요.')
      setNotice(presetId ? '변경 사항을 저장했어요.' : '프리셋을 저장했어요.')
      await loadList(targetType)
    } catch (e) {
      setError(e instanceof Error ? e.message : '저장에 실패했어요.')
    } finally {
      setSaving(false)
    }
  }

  function handleSaveClick() {
    const trimmed = name.trim()
    if (!trimmed) {
      setError('이름을 입력하세요.')
      return
    }
    setError(null)
    if (editingPresetId) {
      setConfirmOverwriteOpen(true)
      return
    }
    void saveOrOverwrite(null)
  }

  async function handleConfirmOverwrite() {
    setConfirmOverwriteOpen(false)
    if (editingPresetId) await saveOrOverwrite(editingPresetId)
  }

  async function handleLoad(id: string, kind: 'load' | 'edit') {
    setLoadingId(id)
    setLoadingKind(kind)
    setError(null)
    setWarning(null)
    setNotice(null)
    try {
      const res = await fetch(`/api/admin/asset-generator/presets/${id}`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? '불러오기에 실패했어요.')
      const resolved = await resolveStudioLoad(data.preset.engineState)
      await onLoadPreset(data.preset.stageRatio, data.preset.layers ?? [], resolved.engine)
      setWarning(resolved.warning)
      setEditingPresetId(kind === 'edit' ? data.preset.id : null)
      setName(data.preset.name)
      setTargetType(data.preset.targetType)
    } catch (e) {
      setError(e instanceof Error ? e.message : '불러오기에 실패했어요.')
    } finally {
      setLoadingId(null)
    }
  }

  async function handleConfirmDelete() {
    const id = confirmDeleteId
    if (!id) return
    setDeletingId(id)
    setError(null)
    try {
      const res = await fetch(`/api/admin/asset-generator/presets/${id}`, { method: 'DELETE' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? '삭제에 실패했어요.')
      setPresets((prev) => prev.filter((p) => p.id !== id))
      if (editingPresetId === id) setEditingPresetId(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : '삭제에 실패했어요.')
    } finally {
      setDeletingId(null)
      setConfirmDeleteId(null)
    }
  }

  const confirmDeleteTarget = presets.find((p) => p.id === confirmDeleteId) ?? null
  const editingPreset = presets.find((p) => p.id === editingPresetId) ?? null

  return (
    <div className="flex flex-col gap-3">
      <Select value={targetType} onValueChange={(v) => handleTargetTypeChange(v as PresetTargetType)}>
        <SelectTrigger aria-label="대상 유형">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {PRESET_TARGET_TYPES.map((t) => (
            <SelectItem key={t} value={t}>
              {PRESET_TARGET_TYPE_LABELS[t]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {editingPresetId && (
        <div className="flex items-center justify-between gap-2 rounded-md border border-primary bg-primary/5 px-2 py-1.5">
          <span className="truncate text-xs text-foreground">‘{editingPreset?.name ?? name}’ 수정 중</span>
          <Button type="button" size="sm" variant="ghost" className="h-6 px-2 text-xs" onClick={() => setEditingPresetId(null)}>
            수정 취소
          </Button>
        </div>
      )}

      <div className="flex gap-2">
        <Input
          placeholder="프리셋 이름"
          value={name}
          maxLength={MAX_NAME_LENGTH}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSaveClick()
          }}
        />
        <Button type="button" onClick={handleSaveClick} disabled={saving}>
          {saving ? '저장 중…' : editingPresetId ? '변경 저장' : '저장'}
        </Button>
      </div>

      {getStudioSave && (
        <p className="break-keep wrap-break-word text-xs text-muted-foreground">
          모드·쉐입·리본·3D·배경·레이어·내보내기 설정을 모두 저장해요.
        </p>
      )}

      {error && <p className="break-keep wrap-break-word text-xs text-destructive">{error}</p>}
      {warning && <p className="break-keep wrap-break-word text-xs text-muted-foreground">{warning}</p>}
      {notice && <p className="break-keep wrap-break-word text-xs text-muted-foreground">{notice}</p>}

      {loading ? (
        <p className="text-sm text-muted-foreground">불러오는 중…</p>
      ) : presets.length === 0 ? (
        <p className="text-sm text-muted-foreground">저장된 프리셋이 없어요.</p>
      ) : (
        <ul className="flex max-h-64 flex-col gap-1.5 overflow-y-auto">
          {presets.map((preset) => (
            <li
              key={preset.id}
              className={`flex items-center justify-between gap-2 rounded-md border px-2 py-1.5 ${
                editingPresetId === preset.id ? 'border-primary bg-primary/5' : 'border-border'
              }`}
            >
              <span className="truncate text-sm text-foreground">{preset.name}</span>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={loadingId === preset.id}
                  onClick={() => handleLoad(preset.id, 'load')}
                >
                  {loadingId === preset.id && loadingKind === 'load' ? '불러오는 중…' : '불러오기'}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={loadingId === preset.id}
                  onClick={() => handleLoad(preset.id, 'edit')}
                >
                  {loadingId === preset.id && loadingKind === 'edit' ? '여는 중…' : '수정'}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-destructive hover:text-destructive"
                  disabled={deletingId === preset.id}
                  onClick={() => setConfirmDeleteId(preset.id)}
                  aria-label={`${preset.name} 삭제`}
                >
                  <IconTrash className="h-4 w-4" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <AlertDialog open={confirmOverwriteOpen} onOpenChange={setConfirmOverwriteOpen}>
        <AlertDialogContent container={themeContainer ?? undefined}>
          <AlertDialogHeader>
            <AlertDialogTitle>프리셋을 덮어쓸까요?</AlertDialogTitle>
            <AlertDialogDescription>
              수정 중인 프리셋을 지금 구성으로 다시 저장해요. 이전 구성은 되돌릴 수 없어요.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction onClick={() => void handleConfirmOverwrite()}>덮어쓰기</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirmDeleteId !== null} onOpenChange={(open) => { if (!open) setConfirmDeleteId(null) }}>
        <AlertDialogContent container={themeContainer ?? undefined}>
          <AlertDialogHeader>
            <AlertDialogTitle>프리셋을 삭제할까요?</AlertDialogTitle>
            <AlertDialogDescription>
              {confirmDeleteTarget?.name} 프리셋과 저장된 이미지를 함께 지워요. 되돌릴 수 없어요.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction onClick={() => void handleConfirmDelete()}>삭제</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
