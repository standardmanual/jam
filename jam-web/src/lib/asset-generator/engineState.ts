/**
 * JAM! 에셋 제너레이터 — 프리셋 `engine_state`(모드별 설정값) 형식·검증 (티켓 20261103_1736, 20261130_1530)
 *
 * 저장 형식:
 * - v1 `{ "mode": "3d", "version": 1, "state": { ... } }` — 3D 설정만(기존 프리셋 호환).
 * - v2 `{ "mode": "studio", "version": 2, "state": { ... } }` — 제작 탭 전체 값(모드·Shape·사용자 쉐입·Ribbon·3D·랜덤 체크·내보내기 크기).
 *   비율·오버레이 레이어는 기존 칸(`stage_ratio`, `layers`)이 맡는다.
 *
 * 저장 API(`presets/route.ts`)가 쓰기 전에 `parseEngineStateInput`으로 검증하고, 화면이 불러올 때도
 * `validateEngineState`로 같은 규칙을 적용한다 — 알 수 없는 `mode`·`version`이나 깨진 값은 불러올 때 무시한다.
 * 알려진 필드만 골라 담으므로 클라이언트가 보낸 나머지 키는 저장되지 않는다.
 *
 * 올린 파일(3D SVG·리본 업로드 스탬프·사용자 쉐입 원본)은 행에 넣지 않는다. 서버가 저장소에 올리고
 * 주소(`svgUrl`·`url`)만 담는다. 다시 저장할 때는 화면이 원문 파일을 다시 보낸다(불러올 때 받아 둔 Blob) —
 * 서버는 클라이언트가 보낸 주소를 호스트만 검사하고 업로드 결과로 항상 덮는다.
 * 불러올 때 파일을 받지 못한 항목은 `keep: true`로 보낸다 — 덮어쓰기에서만 서버가 그 프리셋 행의 기존 주소를
 * 옮겨 담고(클라이언트 주소는 여전히 받지 않는다), 저장되는 JSON에는 `keep`을 남기지 않는다(티켓 20261130_1701).
 */
import { DEFAULT_LOGO3D_PARAMS, type Logo3DParams } from '@/lib/logo-3d/types';
import { isAllowedAssetUrl, isStoredAssetUrl, getAllowedAssetHost } from './presetValidate';

export const ENGINE_STATE_VERSION = 1;
/** 제작 탭 전체 값을 담는 v2 형식(`mode: 'studio'`). */
export const STUDIO_ENGINE_STATE_VERSION = 2;
/**
 * `engineState` JSON 크기 상한(바이트). v2 전체 상태는 쉐입 6개·세그먼트 8개 최대치로도 약 10KB 안쪽이라
 * 32KB를 그대로 둔다(`engineState.test.ts`가 최대치 크기를 실측한다).
 */
export const MAX_ENGINE_STATE_BYTES = 32 * 1024;
/** 올린 SVG를 프리셋 폴더에 두는 파일 이름. */
export const ENGINE_SVG_FILE_NAME = 'engine-3d.svg';
/** v2 업로드 파일 이름 조각: `ribbon-source.{ext}`, `shape-{key}.{ext}`. */
export const RIBBON_SOURCE_FILE_BASE = 'ribbon-source';
export const SHAPE_SOURCE_FILE_PREFIX = 'shape-';
export const MAX_STUDIO_CUSTOM_SHAPES = 6;
const MAX_STUDIO_SEGMENTS = 8;

export const INVALID_ENGINE_STATE_MESSAGE =
  '프리셋을 저장하지 못했어요. 제작 설정의 형식이 올바르지 않아요. 화면을 새로 고친 뒤 다시 저장해 주세요.';
export const ENGINE_STATE_TOO_LARGE_MESSAGE =
  '프리셋을 저장하지 못했어요. 제작 설정이 32KB보다 커요. 글자열이나 올린 파일 정보를 줄인 뒤 다시 저장해 주세요.';
export const ENGINE_STATE_UNSUPPORTED_MESSAGE =
  '프리셋을 저장하지 못했어요. 이 서버가 모르는 모드나 버전의 설정이에요. 화면을 새로 고친 뒤 다시 저장해 주세요.';

export type Logo3DEngineState = {
  source: 'font' | 'svg';
  fontFamily: string;
  fontWeight: number;
  text: string;
  params: Logo3DParams;
  paletteId: string;
  frameColor: string;
  tileColor: string;
  rotX: number;
  rotY: number;
  rotZ: number;
  zoom: number;
  view: 'perspective' | 'isometric';
  /** 올린 SVG의 파일 이름(표시용). 올린 파일이 없으면 없다. */
  svgName?: string;
  /** 올린 SVG의 저장소 주소. 올린 파일이 없으면 없다. */
  svgUrl?: string;
  /**
   * 저장 요청에서만 쓴다(티켓 20261130_1701): 불러올 때 SVG를 받지 못한 채 저장하는 경우, 덮어쓰는 프리셋 행의
   * 기존 `svgUrl`을 서버가 옮겨 담는다. 저장되는 JSON에는 남기지 않는다.
   */
  keep?: true;
};

export type EngineState = { mode: '3d'; version: typeof ENGINE_STATE_VERSION; state: Logo3DEngineState };

export type StudioEngineMode = 'shape' | 'ribbon' | '3d';
export type StudioFileExt = 'png' | 'svg';
export const STUDIO_RAND_KEYS = [
  'count',
  'heights',
  'radii',
  'overlap',
  'metaball',
  'colors',
  'size',
  'rotation',
  'warp',
  'soft',
] as const;
export type StudioRandKey = (typeof STUDIO_RAND_KEYS)[number];

export type StudioShapeState = {
  shape: string;
  glyph: string | null;
  segments: { h: number; rt: number; rb: number; w: number }[];
  width: number;
  overlap: number;
  metaball: boolean;
  merge: number;
  soft: number;
  scale: number;
  rotation: number;
  warp: number;
  grad: string;
  colors: [string, string, string, string, string, string];
  direction: number;
  flow: number;
  shift: number;
  contour: number;
  rim: number;
  bgMode: 'gradient' | 'solid' | 'transparent';
  bgA: string;
  bgB: string;
  bgAngle: number;
  grain: number;
  animate: boolean;
  speed: number;
  metal: number;
  vivid: number;
  seed: number;
};

export type StudioCustomShape = {
  /** `custom{N}` — 글리프 키이자 저장소 파일 이름 조각. */
  key: string;
  name: string;
  width: number;
  /** 원본 파일 확장자. 파일 주소(`url`)는 서버가 업로드 결과로 덮는다. */
  ext: StudioFileExt;
  url?: string;
  /** 저장 요청에서만 쓴다(티켓 20261130_1701): 덮어쓰는 행의 같은 키 `url`을 서버가 옮겨 담는다. 저장 JSON에는 남기지 않는다. */
  keep?: true;
};

export type StudioRibbonState = {
  sizePct: number;
  blurPct: number;
  rotationDeg: number;
  followPath: boolean;
  direction: 'h' | 'v' | 'r';
  backgroundColor: string;
  startColor: string;
  endColor: string;
  linkStartToBackground: boolean;
  irregularityPct: number;
  seed: number;
  speed: number;
  gap: number;
  count: number;
  source:
    | { kind: 'letter'; letter: 'J' | 'A' | 'M' }
    | { kind: 'upload'; fileName?: string; ext: StudioFileExt; url?: string; keep?: true };
};

export type StudioState = {
  engineMode: StudioEngineMode;
  shape: StudioShapeState;
  customShapes: StudioCustomShape[];
  ribbon: StudioRibbonState;
  logo3d: Logo3DEngineState;
  randOn: Record<StudioRandKey, boolean>;
  exportSize: number;
  videoSize: number;
};

export type StudioEngineState = { mode: 'studio'; version: typeof STUDIO_ENGINE_STATE_VERSION; state: StudioState };

export type AnyEngineState = EngineState | StudioEngineState;

export type EngineStateResult = { ok: true; value: AnyEngineState } | { ok: false; message: string };

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;
const MAX_SHORT_STRING = 100;
const INVALID = { ok: false, message: INVALID_ENGINE_STATE_MESSAGE } as const;

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function shortString(v: unknown): v is string {
  return typeof v === 'string' && v.length <= MAX_SHORT_STRING;
}

function hex(v: unknown): v is string {
  return typeof v === 'string' && HEX_COLOR.test(v);
}

/** 주소 칸: 없으면 통과(url 없음), 있으면 허용 호스트의 저장소 주소여야 한다. */
function optionalStoredUrl(v: unknown, allowedHost: string | null): { ok: boolean; url?: string } {
  if (v === undefined) return { ok: true };
  if (typeof v !== 'string' || !isStoredAssetUrl(v) || !isAllowedAssetUrl(v, allowedHost)) return { ok: false };
  return { ok: true, url: v };
}

/** `keep` 표시: 없으면 통과, `true`만 허용한다(티켓 20261130_1701). */
function parseKeep(v: unknown): { ok: boolean; keep?: true } {
  if (v === undefined) return { ok: true };
  return v === true ? { ok: true, keep: true } : { ok: false };
}

/** 3D 설정(v1 `state`와 v2 `state.logo3d`가 같은 모양)을 검사한다. 위반이면 null. */
function parseLogo3dState(s: unknown, allowedHost: string | null): Logo3DEngineState | null {
  if (!isRecord(s)) return null;
  if (s.source !== 'font' && s.source !== 'svg') return null;
  if (s.view !== 'perspective' && s.view !== 'isometric') return null;
  if (!shortString(s.fontFamily) || s.fontFamily.trim() === '') return null;
  if (!shortString(s.text) || !shortString(s.paletteId)) return null;
  if (typeof s.frameColor !== 'string' || !HEX_COLOR.test(s.frameColor)) return null;
  if (typeof s.tileColor !== 'string' || !HEX_COLOR.test(s.tileColor)) return null;
  if (!isFiniteNumber(s.fontWeight)) return null;
  if (!isFiniteNumber(s.rotX) || !isFiniteNumber(s.rotY) || !isFiniteNumber(s.rotZ)) return null;
  if (!isFiniteNumber(s.zoom) || s.zoom <= 0) return null;

  if (!isRecord(s.params)) return null;
  const params = { ...DEFAULT_LOGO3D_PARAMS };
  for (const key of Object.keys(DEFAULT_LOGO3D_PARAMS) as (keyof Logo3DParams)[]) {
    const v = s.params[key];
    if (!isFiniteNumber(v)) return null;
    params[key] = v;
  }

  const state: Logo3DEngineState = {
    source: s.source,
    fontFamily: s.fontFamily,
    fontWeight: s.fontWeight,
    text: s.text,
    params,
    paletteId: s.paletteId,
    frameColor: s.frameColor,
    tileColor: s.tileColor,
    rotX: s.rotX,
    rotY: s.rotY,
    rotZ: s.rotZ,
    zoom: s.zoom,
    view: s.view,
  };

  if (s.svgName !== undefined) {
    if (typeof s.svgName !== 'string' || s.svgName.length > 200) return null;
    state.svgName = s.svgName;
  }
  if (s.svgUrl !== undefined) {
    if (typeof s.svgUrl !== 'string' || !isStoredAssetUrl(s.svgUrl) || !isAllowedAssetUrl(s.svgUrl, allowedHost)) return null;
    state.svgUrl = s.svgUrl;
  }
  const keep = parseKeep(s.keep);
  if (!keep.ok) return null;
  if (keep.keep) state.keep = true;
  return state;
}

const SHAPE_NUMBER_KEYS = [
  'width',
  'overlap',
  'merge',
  'soft',
  'scale',
  'rotation',
  'warp',
  'direction',
  'flow',
  'shift',
  'contour',
  'rim',
  'bgAngle',
  'grain',
  'speed',
  'metal',
  'vivid',
  'seed',
] as const;

function parseShapeState(s: unknown): StudioShapeState | null {
  if (!isRecord(s)) return null;
  if (!shortString(s.shape) || !shortString(s.grad)) return null;
  if (s.glyph !== null && !shortString(s.glyph)) return null;
  if (s.bgMode !== 'gradient' && s.bgMode !== 'solid' && s.bgMode !== 'transparent') return null;
  if (typeof s.metaball !== 'boolean' || typeof s.animate !== 'boolean') return null;
  if (!hex(s.bgA) || !hex(s.bgB)) return null;
  if (!Array.isArray(s.colors) || s.colors.length !== 6 || !s.colors.every(hex)) return null;
  if (!Array.isArray(s.segments) || s.segments.length < 1 || s.segments.length > MAX_STUDIO_SEGMENTS) return null;
  const segments: StudioShapeState['segments'] = [];
  for (const g of s.segments) {
    if (!isRecord(g) || !isFiniteNumber(g.h) || !isFiniteNumber(g.rt) || !isFiniteNumber(g.rb) || !isFiniteNumber(g.w)) return null;
    segments.push({ h: g.h, rt: g.rt, rb: g.rb, w: g.w });
  }
  const nums: Record<string, number> = {};
  for (const key of SHAPE_NUMBER_KEYS) {
    const v = s[key];
    if (!isFiniteNumber(v)) return null;
    nums[key] = v;
  }
  return {
    shape: s.shape,
    glyph: s.glyph as string | null,
    segments,
    metaball: s.metaball,
    animate: s.animate,
    grad: s.grad,
    colors: s.colors as StudioShapeState['colors'],
    bgMode: s.bgMode,
    bgA: s.bgA,
    bgB: s.bgB,
    ...(nums as Pick<StudioShapeState, (typeof SHAPE_NUMBER_KEYS)[number]>),
  };
}

const RIBBON_NUMBER_KEYS = ['sizePct', 'blurPct', 'rotationDeg', 'irregularityPct', 'seed', 'speed', 'gap', 'count'] as const;

function parseRibbonState(s: unknown, allowedHost: string | null): StudioRibbonState | null {
  if (!isRecord(s)) return null;
  const nums: Record<string, number> = {};
  for (const key of RIBBON_NUMBER_KEYS) {
    const v = s[key];
    if (!isFiniteNumber(v)) return null;
    nums[key] = v;
  }
  if (typeof s.followPath !== 'boolean' || typeof s.linkStartToBackground !== 'boolean') return null;
  if (s.direction !== 'h' && s.direction !== 'v' && s.direction !== 'r') return null;
  if (!hex(s.backgroundColor) || !hex(s.startColor) || !hex(s.endColor)) return null;
  const src = s.source;
  if (!isRecord(src)) return null;
  let source: StudioRibbonState['source'];
  if (src.kind === 'letter') {
    if (src.letter !== 'J' && src.letter !== 'A' && src.letter !== 'M') return null;
    source = { kind: 'letter', letter: src.letter };
  } else if (src.kind === 'upload') {
    if (src.ext !== 'png' && src.ext !== 'svg') return null;
    const upload: Extract<StudioRibbonState['source'], { kind: 'upload' }> = { kind: 'upload', ext: src.ext };
    if (src.fileName !== undefined) {
      if (typeof src.fileName !== 'string' || src.fileName.length > 200) return null;
      upload.fileName = src.fileName;
    }
    const url = optionalStoredUrl(src.url, allowedHost);
    if (!url.ok) return null;
    if (url.url) upload.url = url.url;
    const keep = parseKeep(src.keep);
    if (!keep.ok) return null;
    if (keep.keep) upload.keep = true;
    source = upload;
  } else {
    return null;
  }
  return {
    ...(nums as Pick<StudioRibbonState, (typeof RIBBON_NUMBER_KEYS)[number]>),
    followPath: s.followPath,
    linkStartToBackground: s.linkStartToBackground,
    direction: s.direction,
    backgroundColor: s.backgroundColor,
    startColor: s.startColor,
    endColor: s.endColor,
    source,
  };
}

function parseStudioState(s: unknown, allowedHost: string | null): StudioState | null {
  if (!isRecord(s)) return null;
  if (s.engineMode !== 'shape' && s.engineMode !== 'ribbon' && s.engineMode !== '3d') return null;
  if (!isFiniteNumber(s.exportSize) || !isFiniteNumber(s.videoSize)) return null;
  if (!isRecord(s.randOn)) return null;
  const randOn = {} as Record<StudioRandKey, boolean>;
  for (const key of STUDIO_RAND_KEYS) {
    const v = s.randOn[key];
    if (typeof v !== 'boolean') return null;
    randOn[key] = v;
  }
  if (!Array.isArray(s.customShapes) || s.customShapes.length > MAX_STUDIO_CUSTOM_SHAPES) return null;
  const customShapes: StudioCustomShape[] = [];
  const seen = new Set<string>();
  for (const c of s.customShapes) {
    if (!isRecord(c) || typeof c.key !== 'string' || !/^custom\d{1,6}$/.test(c.key) || seen.has(c.key)) return null;
    if (!shortString(c.name) || !isFiniteNumber(c.width)) return null;
    if (c.ext !== 'png' && c.ext !== 'svg') return null;
    const url = optionalStoredUrl(c.url, allowedHost);
    if (!url.ok) return null;
    const keep = parseKeep(c.keep);
    if (!keep.ok) return null;
    seen.add(c.key);
    customShapes.push({
      key: c.key,
      name: c.name,
      width: c.width,
      ext: c.ext,
      ...(url.url ? { url: url.url } : {}),
      ...(keep.keep ? { keep: true as const } : {}),
    });
  }
  const shape = parseShapeState(s.shape);
  const ribbon = parseRibbonState(s.ribbon, allowedHost);
  const logo3d = parseLogo3dState(s.logo3d, allowedHost);
  if (!shape || !ribbon || !logo3d) return null;
  return { engineMode: s.engineMode, shape, customShapes, ribbon, logo3d, randOn, exportSize: s.exportSize, videoSize: s.videoSize };
}

/**
 * 이미 파싱한 값을 검사해 알려진 필드만 담은 상태로 돌려준다(v1 `'3d'`·v2 `'studio'`).
 * 알 수 없는 mode·version은 `ENGINE_STATE_UNSUPPORTED_MESSAGE`, 그 밖의 위반은 `INVALID_ENGINE_STATE_MESSAGE`.
 */
export function validateEngineState(raw: unknown, allowedHost: string | null = getAllowedAssetHost()): EngineStateResult {
  if (!isRecord(raw)) return INVALID;
  if (raw.mode === '3d' && raw.version === ENGINE_STATE_VERSION) {
    const state = parseLogo3dState(raw.state, allowedHost);
    return state ? { ok: true, value: { mode: '3d', version: ENGINE_STATE_VERSION, state } } : INVALID;
  }
  if (raw.mode === 'studio' && raw.version === STUDIO_ENGINE_STATE_VERSION) {
    const state = parseStudioState(raw.state, allowedHost);
    return state ? { ok: true, value: { mode: 'studio', version: STUDIO_ENGINE_STATE_VERSION, state } } : INVALID;
  }
  return { ok: false, message: ENGINE_STATE_UNSUPPORTED_MESSAGE };
}

/** 폼 필드로 받은 JSON 문자열을 크기 → 파싱 → 검증 순서로 검사한다. */
export function parseEngineStateInput(text: string, allowedHost: string | null = getAllowedAssetHost()): EngineStateResult {
  if (new TextEncoder().encode(text).length > MAX_ENGINE_STATE_BYTES) {
    return { ok: false, message: ENGINE_STATE_TOO_LARGE_MESSAGE };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return INVALID;
  }
  return validateEngineState(parsed, allowedHost);
}
