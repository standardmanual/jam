/**
 * /intro 캡처 이미지·좌표 읽기 (티켓 20261201_0030 C-2). 이 모듈이 `targets.meta.json`을 읽는 유일한 곳이다.
 *
 * 파일 계약
 * - 이미지: `public/intro/captures/{id}.webp` (id는 `CAPTURE_IDS`)
 * - 좌표: `public/intro/captures/targets.meta.json` = {"version":1,"images":{"<id>":{"width","height","targets":{"<이름>":{"x","y","w","h"}}}}}
 *   이미지 픽셀 기준 요소 경계 상자다. 점·확대 중심은 상자 중심을 이미지 폭·높이로 나눈 비율로 쓴다.
 *
 * 캡처를 아직 안 만든 상태(meta의 images가 비어 있음)나 meta가 깨진 상태에서도 던지지 않는다.
 * 이미지 항목이 없으면 «빈 판 틀»(글자 없음)과 기본 비율(판 가운데)로 물러선다 — 없는 파일은 요청하지도 않아 404가 나지 않는다.
 */
import raw from '../../../public/intro/captures/targets.meta.json'
import { CAPTURE_BLANK_SIZE, CAPTURE_DEFAULT_TARGET } from '@/components/intro/introConfig'

/** 사용자가 지도 화면을 직접 제공하는 id. `capture.mjs`가 만들지 않는다 */
export const MAP_CAPTURE_IDS = ['map-pins', 'map-poi-limited', 'map-poi-piece-1', 'map-poi-piece-2-empty', 'map-poi-piece-2'] as const

export const CAPTURE_IDS = [
  'today',
  'today-full',
  'badges-activity',
  'badges-collection',
  'badges-checkin',
  'checkin-map',
  'checkin-card',
  'missions',
  'missions-full',
  'inventory-empty',
  'inventory-filled',
  'profile',
  // 시나리오 D·B(티켓 20261201_0201 C-3)
  'mission-default',
  'mission-pressed',
  'sync-running',
  'sync-reveal',
  'poi-limited',
  'poi-piece-1',
  'poi-piece-2-empty',
  'poi-piece-2',
  'news-1',
  'news-2',
  'news-3',
  'news-4',
  'gauge-start',
  'gauge-full',
  'gauge-next',
  'gauge-risen',
  'collection-6',
  'collection-9',
  // 시나리오 C(티켓 20261201_1042): 믹스 화면 재료 0·1·3·5칸, 믹스 성공 결과, 동기화 알약만 있는 상단 바, 동기화 획득 연출(USB 메모리), 장소 카드 두 곳
  'combine-0',
  'combine-1',
  'combine-3',
  'combine-5',
  'combine-result',
  'sync-pill',
  'sync-reveal-usb',
  'poi-hapjeong',
  'poi-hongdae',
  // 시나리오 A(티켓 20261201_1256): 미션 상세(기본·«참가» 눌림), «남산» 장소 카드(빈·드랍 있음)·픽업 시트, «북악산» 장소 카드(빈·내 아이템)·드랍 시트, 픽업 소식
  'relay-mission-default',
  'relay-mission-pressed',
  'relay-poi-namsan-empty',
  'relay-poi-namsan',
  'relay-pickup-sheet',
  'relay-poi-bukak-empty',
  'relay-drop-sheet',
  'relay-poi-bukak-mine',
  'relay-news',
  // 오픈 마디 ②(티켓 20261201_1443): 오픈용 투데이(실제 홈 피드 카드), 획득 연출 배지 카드 1·2·3장째와 JAM 카드
  'today-open',
  'reveal-open-1',
  'reveal-open-2',
  'reveal-open-3',
  'reveal-open-jam',
  // 철학 마디 ③④⑤(티켓 20261201_1446 C-5b): Strava 미연동 투데이, 친구 활동 피드, 트라이브 선택 화면(선택 없음 0, 트라이브 1~5 선택)
  'today-strava',
  'feed-friends',
  'tribe-pick-0',
  'tribe-pick-1',
  'tribe-pick-2',
  'tribe-pick-3',
  'tribe-pick-4',
  'tribe-pick-5',
  // 지도 캡처 자리(예약). 파일·meta 항목은 사용자가 준다 — 같은 id로 들어오면 코드 수정 없이 지도 없는 장소 카드를 대신한다
  'map-pins',
  'map-poi-limited',
  'map-poi-piece-1',
  'map-poi-piece-2-empty',
  'map-poi-piece-2',
] as const
export type CaptureId = (typeof CAPTURE_IDS)[number]

export const CAPTURE_TARGET_NAMES = [
  'badgesTab.activity',
  'badgesTab.collection',
  'badgesTab.checkin',
  'checkinMarker',
  'inventoryEmptySlot',
  'profileTribeLine',
  'todayFeedCard',
  'missionJoinButton',
  'syncButton',
  'poiPickupButton',
  'poiPieceRow',
  'chapterGauge',
  'collectionGrid',
  'combineSlotGrid',
  'combineRecipeRow',
  'mixButton',
  // 시나리오 A: 픽업 시트의 일련번호·픽업 단추, 드랍 개체 선택 시트의 개체 한 장, 소식 맨 위 줄
  'poiSerial',
  'poiSheetButton',
  'poiDropCandidate',
  'newsTopRow',
  // 철학 마디: ③ 투데이의 «진행» 칸, ④ 친구 활동 피드의 행 목록과 첫째·셋째 행, ⑤ 트라이브 카드 목록
  'todayStatusLeft',
  'feedList',
  'feedRow1',
  'feedRow3',
  'tribeList',
] as const
export type CaptureTargetName = (typeof CAPTURE_TARGET_NAMES)[number]

export interface CaptureRect {
  x: number
  y: number
  w: number
  h: number
}

export interface CaptureEntry {
  width: number
  height: number
  targets: Partial<Record<string, CaptureRect>>
}

export interface CaptureMeta {
  version: 1
  images: Partial<Record<string, CaptureEntry>>
}

export const EMPTY_CAPTURE_META: CaptureMeta = { version: 1, images: {} }

const isPositive = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0
const isNonNegative = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0

function isRect(v: unknown): v is CaptureRect {
  if (typeof v !== 'object' || v === null) return false
  const r = v as Record<string, unknown>
  return isNonNegative(r.x) && isNonNegative(r.y) && isPositive(r.w) && isPositive(r.h)
}

/** meta 스키마 위반 목록. 비어 있으면 올바르다(시험이 쓴다) */
export function validateCaptureMeta(value: unknown): string[] {
  const errors: string[] = []
  if (typeof value !== 'object' || value === null) return ['meta가 객체가 아니에요']
  const meta = value as { version?: unknown; images?: unknown }
  if (meta.version !== 1) errors.push('version은 1이어야 해요')
  if (typeof meta.images !== 'object' || meta.images === null) return [...errors, 'images가 객체가 아니에요']
  for (const [id, entryRaw] of Object.entries(meta.images as Record<string, unknown>)) {
    if (!(CAPTURE_IDS as readonly string[]).includes(id)) errors.push(`${id}: 모르는 이미지 id예요`)
    const entry = entryRaw as { width?: unknown; height?: unknown; targets?: unknown } | null
    if (!entry || !isPositive(entry.width) || !isPositive(entry.height)) {
      errors.push(`${id}: width·height가 양수가 아니에요`)
      continue
    }
    if (typeof entry.targets !== 'object' || entry.targets === null) {
      errors.push(`${id}: targets가 객체가 아니에요`)
      continue
    }
    for (const [name, rect] of Object.entries(entry.targets as Record<string, unknown>)) {
      if (!(CAPTURE_TARGET_NAMES as readonly string[]).includes(name)) errors.push(`${id}.${name}: 모르는 대상 이름이에요`)
      else if (!isRect(rect)) errors.push(`${id}.${name}: x·y·w·h가 올바르지 않아요`)
      else if (rect.x + rect.w > (entry.width as number) + 1 || rect.y + rect.h > (entry.height as number) + 1) {
        errors.push(`${id}.${name}: 상자가 이미지 밖으로 나가요`)
      }
    }
  }
  return errors
}

/** 올바른 항목만 골라 읽는다. 깨진 항목은 버리고 던지지 않는다 */
export function parseCaptureMeta(value: unknown): CaptureMeta {
  if (validateCaptureMeta(value).length === 0) return value as CaptureMeta
  try {
    const images = (value as { images?: Record<string, unknown> } | null)?.images ?? {}
    const kept: CaptureMeta['images'] = {}
    for (const [id, entry] of Object.entries(images)) {
      if (validateCaptureMeta({ version: 1, images: { [id]: entry } }).length === 0) kept[id] = entry as CaptureEntry
    }
    return { version: 1, images: kept }
  } catch {
    return EMPTY_CAPTURE_META
  }
}

export const captureMeta: CaptureMeta = parseCaptureMeta(raw)

export const captureSrc = (id: string) => `/intro/captures/${id}.webp`

/** id의 이미지 항목. 캡처가 없으면 null(빈 판 틀) */
export function captureEntry(id: CaptureId, meta: CaptureMeta = captureMeta): CaptureEntry | null {
  return meta.images[id] ?? null
}

/** 앞선 것부터 항목이 있는 첫 id. 모두 없으면 null */
export function firstAvailable(ids: readonly CaptureId[], meta: CaptureMeta = captureMeta): CaptureId | null {
  return ids.find((id) => meta.images[id]) ?? null
}

export interface Ratio {
  x: number
  y: number
}

/** 대상 요소 상자 중심의 이미지 비율. 이미지·대상이 없으면 판 가운데 */
export function targetRatio(id: CaptureId, name: CaptureTargetName, meta: CaptureMeta = captureMeta): Ratio {
  const entry = captureEntry(id, meta)
  const rect = entry?.targets[name]
  if (!entry || !rect) return CAPTURE_DEFAULT_TARGET
  return { x: (rect.x + rect.w / 2) / entry.width, y: (rect.y + rect.h / 2) / entry.height }
}

/** 대상 요소 상자(이미지 픽셀)를 이미지 폭·높이로 나눈 비율. 이미지·대상이 없으면 null이라 호출부가 «가리킬 곳 없음»으로 다룬다 */
export function targetRect(id: CaptureId, name: CaptureTargetName, meta: CaptureMeta = captureMeta): { x: number; y: number; w: number; h: number } | null {
  const entry = captureEntry(id, meta)
  const rect = entry?.targets[name]
  if (!entry || !rect) return null
  return { x: rect.x / entry.width, y: rect.y / entry.height, w: rect.w / entry.width, h: rect.h / entry.height }
}

/** 이미지 높이/폭. 이미지가 없으면 빈 판 틀 크기를 따른다 */
export function captureAspect(id: CaptureId, meta: CaptureMeta = captureMeta): number {
  const entry = captureEntry(id, meta)
  return entry ? entry.height / entry.width : CAPTURE_BLANK_SIZE.height / CAPTURE_BLANK_SIZE.width
}
