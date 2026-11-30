import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RarityBadge, getRarityLabel } from '@/components/ui/RarityBadge';
import { BadgeLevelChip } from '@/components/ui/BadgeLevelChip';
import { IconButton } from './IconButton';
import Button from './Button';
import { LockedTile } from '@/components/ui/LockedTile';
import { LOGO_GLYPHS } from '@/components/ui/CategorySticker';
import type { CSSProperties, ReactNode } from 'react';
import type { Rarity } from '@/components/ui/RarityBadge';
import { useReducedMotion } from '@/lib/motion';

/** 캐러셀 카드 1장이 그리는 배지 데이터 */
export interface BadgeRevealItem {
  id: string;
  name: string;
  description: string;
  /** 빈 문자열·null이면 실루엣 폴백 아이콘을 그린다 */
  imageUrl?: string | null;
  /**
   * `null`은 "등급이 존재하지 않음"(무한레벨형)이라 등급 칩도 등급 낭독도 하지 않는다.
   * `undefined`(미지정)는 기존대로 common으로 취급한다.
   */
  rarity?: Rarity | null;
  /**
   * 레벨형 배지의 Lv.N (v5, 마이그레이션 130). 값이 있으면 등급 칩 대신 `BadgeLevelChip`을
   * 그리고, 라이브 리전도 등급 대신 레벨을 읽는다. `rarity`와 배타적이다.
   */
  level?: number | null;
  /**
   * 지금까지 이 배지를 획득한 횟수. 2 이상이면 칩 줄에 «×N»이 붙는다.
   * 반복형의 회차는 발급이 아니라 피드·연출을 다시 만들지 않으므로(20260905_0030 §2),
   * 「카드 장수」가 아니라 이 값이 회차의 출처다.
   */
  earnCount?: number;
  /**
   * 잠긴 아이템 배지 — `true`이면 `imageUrl`을 무시하고 그림 자리에 중립 «잠금 타일»(자물쇠)을 그린다.
   * 사람 모양 폴백 아이콘은 쓰지 않는다. `name`·`description`은 호출부가 가린 문구(예: «잠긴 아이템 배지», «여는 데 잼 60만큼 채워야 해요»)로 넘긴다.
   * 생략하면 지금과 똑같이 그린다.
   */
  locked?: boolean;
}

export interface BadgeRevealCarouselProps {
  /**
   * 오버레이 표시 여부.
   * 배지 드랍 엔진의 최종 결과가 나온 뒤에만 true로 올린다 — 열리면 곧바로 실제 배지 카드다.
   * 결과를 기다리는 동안의 대기 표현은 호출부 버튼의 loading 스피너가 담당한다.
   * false → true로 바뀔 때마다 중앙 카드는 항상 첫 배지(0번)로 돌아온다 — 직전 노출에서
   * 스와이프한 위치가 남지 않는다.
   */
  open: boolean;
  /**
   * 노출할 배지 목록(획득 순서 그대로) — **서버가 상한(10장)까지 잘라 내려준다**.
   * 호출부는 받은 배열을 그대로 넘기고, 잘려나간 잔여 개수를 moreCount로 넘긴다.
   * (상한 상수는 서버 `src/lib/strava/sync.ts`의 EARNED_BADGE_DETAIL_LIMIT 한 곳에만 있다)
   */
  items?: BadgeRevealItem[];
  /** 마지막 "전체 보기" 카드에 표시할 잔여 개수. 0이면 카드 미표시 */
  moreCount?: number;
  /**
   * 받은 JAM 카드(티켓 20261130_1423). 주면 모든 카드 뒤, 맨 마지막에 한 장이 더 붙는다.
   * 오렌지 원 안에 `value`(검정 굵은 숫자)와 JAM 로고 캡슐을 그린다. `message`(획득 안내 문장)는 화면에 그리지 않고 스크린리더(라이브 리전)만 읽는다.
   * 문장은 만들지 않는다 — 호출부가 `value`와 `message`를 문자열로 넘긴다. 생략하면 카드가 없다.
   */
  jam?: { value: string; message: string };
  /**
   * 판 안 표시 변형(티켓 20261130_1518, 사용자 승인 2026-11-30). 켜면 화면 전체를 덮지 않고 부모 박스(position이 있는 요소) 안을 채운다.
   * 배경 막·흐림·대화상자 역할·닫기 버튼·키보드·드래그를 모두 끈다. 카드 모양과 3D 이동은 그대로다.
   * `/intro`처럼 서비스 화면을 판 안에서 보여 주는 표시 전용 자리에서 쓴다. 기본 false(이전과 같다).
   */
  contained?: boolean;
  /** 현재 카드 번호(0부터)를 호출부가 정한다. 주면 `contained`와 상관없이 이 값이 활성 카드이고, 카드 수를 넘으면 순환한다. */
  index?: number;
  /** "전체 보기" CTA 클릭 — 이동 경로는 호출부 책임 */
  onMoreClick?: () => void;
  /** 닫기 버튼·Escape */
  onClose?: () => void;
  /** 중앙 카드 폭(px). 기본 292 ≈ 서비스 컬럼 430px의 68%(344px 대비 85%) */
  cardWidth?: number;
  /** 카드 높이(px). 생략 시 cardWidth × 1.34 */
  cardHeight?: number;
  /** 닫기 버튼 aria-label */
  closeLabel?: string;
  /** "전체 보기" CTA 라벨 */
  moreLabel?: string;
  /**
   * "전체 보기" 카드 본문 문구. 문자열이면 그대로, 함수면 잔여 개수를 받아 문자열을 만든다.
   * 기본값 `(n) => \`배지 ${n}개를 더 획득했어요\``.
   * 서비스는 i18n 사전(`d`)에서 주입해 쓴다.
   */
  moreMessage?: string | ((count: number) => string);
  /**
   * 반복 획득 «×N»을 보조기술이 읽을 문구. 기본값 `(n) => \`${n}번 획득했어요\``.
   * 서비스는 i18n 사전(`d.badges.earnCountAria`)에서 주입한다.
   */
  earnCountMessage?: string | ((count: number) => string);
  /**
   * dialog·carousel aria-label.
   * 중앙 카드의 등급·이름·설명은 오버레이 안 라이브 리전이 따로 읽는다 —
   * "열렸다 + 몇 개 획득" 안내는 호출부가 별도 라이브 리전으로 처리한다.
   */
  ariaLabel?: string;
  /**
   * 선택 모드 — 중앙 카드 하단에 토글 버튼(`aria-pressed`)이 생기고, 선택된 카드는 안쪽 링 + 체크 칩으로 구분한다.
   * 카드 아래쪽 72px를 토글 자리로 비운다. 기본 false(이전 화면 그대로).
   * 선택 상태와 개수 제한은 호출부가 소유한다(`selectedIds`·`onToggleSelect`·`selectionFull`).
   */
  selectable?: boolean;
  /** 선택된 항목 id 목록(제어). `selectable`일 때만 쓴다 */
  selectedIds?: string[];
  /** 토글 클릭 — 눌린 항목의 `id`를 넘긴다. 선택·해제 판단은 호출부가 한다 */
  onToggleSelect?: (id: string) => void;
  /** 선택 전 토글 라벨. 기본 '고르기' */
  selectLabel?: string;
  /** 선택 후 토글 라벨. 기본 '골랐어요' */
  selectedLabel?: string;
  /**
   * 더 고를 수 없는 상태(정한 개수를 다 채움). 안 고른 카드의 토글은 `aria-disabled`가 되어 눌러도 반응하지 않고,
   * 이미 고른 카드는 해제할 수 있다.
   */
  selectionFull?: boolean;
  /**
   * 오버레이 위쪽 슬롯. `header`·`footer` 중 하나라도 있으면 «헤더 / 스테이지 / 푸터» 세로 배치가 되고
   * 스테이지는 남는 가운데 영역에서 세로 중앙에 놓인다. 다이얼로그의 자식이라 포커스 트랩이 슬롯 안 버튼까지 돈다.
   * 안전영역 여백·배경은 슬롯 내용(호출부)이 책임진다.
   */
  header?: ReactNode;
  /** 오버레이 아래쪽 슬롯. `header`와 같은 규칙 */
  footer?: ReactNode;
  /** true면 닫기 버튼(soft disabled)과 Escape를 함께 막는다. 제출 중처럼 닫으면 안 되는 동안 쓴다 */
  closeDisabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

/**
 * BadgeRevealCarousel — 배지 획득 연출용 3D 코버플로우 캐러셀 (오버레이 포함 패턴).
 *
 * 역할
 *   동기화 등으로 새로 획득한 배지를 전체 화면 오버레이 위에서 한 장씩 보여준다.
 *   배지 드랍 엔진의 **최종 결과가 나온 뒤에만** 열린다 — 열리면 곧바로 실제 배지 카드다.
 *   (20260824_001: 응답을 기다리는 "빈 카드 스핀" 단계는 폐기했다. 대기 표현은 호출부
 *    버튼의 loading 스피너가 담당한다.)
 *
 * 슬롯 (카드 1장 세로 구성)
 *   배지 이미지 → 칩 줄 → 이름 → 설명(3줄 클램프)
 *   이미지가 없으면 실루엣 SVG 폴백을 그린다.
 *
 *   칩 줄은 «등급 pill 또는 Lv.N 칩» + «×N»이다(티켓 20260905_0038 B).
 *   v5 레벨형 배지는 `rarity`가 NULL이라 `RarityBadge`가 아무것도 그리지 않는다 —
 *   `level`이 오면 `BadgeLevelChip`으로 갈라진다(두 축은 배타적이라 칩은 언제나 한 개).
 *   `earnCount`가 2 이상이면 그 옆에 «×N»이 붙는다.
 *
 * 반복 획득 접기
 *   같은 배지가 여러 장으로 펴지면 넘겨도 넘겨도 같은 카드가 나온다. 그래서 `items`에 같은
 *   `id`가 여러 번 오면 **첫 등장 자리에서 한 장으로 접고** 접힌 수를 ×N에 반영한다.
 *   (서버가 이미 중복을 제거해 내려주지만, 접기는 표현 계층의 불변식이라 여기서도 보장한다.)
 *
 * 개수별 규칙
 *   0장  — 아무것도 렌더하지 않는다(캐러셀 미노출). 호출부가 애초에 열지 않는 것이 정상 경로.
 *   1장  — 이웃 카드 없음, 플리킹 비활성.
 *   2장  — 왼쪽 없음, 오른쪽에만 1장. rel 정규화를 "양수 우선"으로 접어 왼쪽에 붙지 않게 한다.
 *   3장+ — 좌우 1장씩 peek.
 *
 * 인터랙션 모드
 *   - 좌우 포인터 드래그(플리킹): 거리 120px 또는 속도 0.5px·ms 이상이면 한 칸 이동.
 *   - 키보드 ArrowLeft / ArrowRight.
 *   - 중앙 카드 탭으로 넘기는 동작은 **없다**(닫기 버튼 오조작 방지).
 *   - 배경(오버레이) 탭으로 닫는 동작도 **없다**. 닫기는 닫기 버튼과 Escape 두 경로뿐이다
 *     — 카드 밖 영역이 화면 대부분이라 스와이프 중 의도치 않게 닫히는 사고를 막는다.
 *
 * 선택 모드 (`selectable`, 티켓 20261017_1425 2회)
 *   «여러 장 중 몇 장만 고르는» 화면(받을 수 있는 수보다 많이 나왔을 때)을 같은 캐러셀 위에서 만든다.
 *   중앙 카드 하단에 토글 버튼(`selectLabel` / `selectedLabel`)이 생기고, 선택된 카드는 안쪽 링 + 체크 칩으로
 *   구분한다(색만으로 구분하지 않는다). 토글은 카드 DOM 안이되 `BadgeCard`(aria-hidden) **밖**에 두고 `aria-pressed`를 단다.
 *   선택 상태·개수 제한은 호출부가 소유한다 — `selectedIds`와 `onToggleSelect(id)`로 제어하고, 더 고를 수 없으면
 *   `selectionFull`을 켠다(안 고른 카드의 토글은 `aria-disabled`, 이미 고른 카드는 해제할 수 있다).
 *   선택 모드에서는 카드 아래쪽 72px를 토글 자리로 비우고 이미지를 조금 줄여 이름 2줄과 겹치지 않게 한다.
 *   기본값(`selectable` false)에서는 카드 DOM·화면이 이전과 같다.
 *
 * 슬롯 (`header`, `footer`)
 *   오버레이 위·아래에 호출부가 넣는 영역. 하나라도 있으면 «헤더 / 스테이지 / 푸터»의 세로 배치가 되고 스테이지는
 *   남는 가운데 영역에서 세로 중앙에 놓인다. 둘 다 다이얼로그의 자식이라 포커스 트랩이 슬롯 안 버튼까지 돈다.
 *   기본값(없음)에서는 스테이지가 오버레이 정중앙에 놓이는 이전 배치 그대로다.
 *
 * `closeDisabled`
 *   제출 중처럼 닫으면 안 되는 동안 닫기 버튼(소프트 disabled)과 Escape를 함께 막는다.
 *
 * 접근성
 *   role="dialog" / aria-modal / Escape 닫기 / 포커스 트랩(BottomSheet·ModalToast와 동일 패턴).
 *   중앙 카드의 텍스트(등급·이름·설명)는 **오버레이 안에 상시 마운트된 라이브 리전**이
 *   대신 읽는다(20260823_008). 카드 DOM은 3D 변환·순환으로 노드가 옮겨다녀 그 자체를
 *   라이브 리전으로 쓸 수 없기 때문이다. 대신 카드 안쪽 텍스트는 aria-hidden으로 접어
 *   같은 내용이 두 번 읽히지 않게 한다("전체 보기" 버튼은 그대로 초점 이동 대상이다).
 *   ※ 오버레이가 "열렸다"는 사실과 획득 개수 안내는 호출부(서비스 래퍼)가 별도 라이브
 *   리전으로 알린다 — 라이브 리전은 마운트 시점의 초기 내용을 읽지 않기 때문이다.
 *   prefers-reduced-motion이면 3D 틸트(rotateY·translateZ)를 제거하고 단순 페이드로
 *   대체한다(디자인 시스템은 서비스 코드를 import할 수 없어 동일 로직을 내부 구현).
 *
 * 레이아웃 메모
 *   중앙 카드 폭 기본 292px ≈ 서비스 컬럼(430px)의 68%(344px 대비로는 85%). 이웃 카드는
 *   화면 밖으로 잘려도 된다.
 *   닫기 버튼은 **카드마다 카드 안 오른쪽 위**에 있다(티켓 20261130_1423). 예전에는 스테이지 기준 한 개를
 *   카드 밖에 고정했는데, 카드를 넘겨도 버튼이 제자리에 남아 카드와 따로 보였다. 이웃 카드의 버튼은 카드와 함께
 *   기울고 줄어들지만 `aria-hidden`·`pointer-events: none`이라 눌리거나 포커스되지 않고, 중앙 카드는 변환이 없다.
 *   `jam`을 주면 맨 마지막에 «이번에 받은 JAM» 카드가 한 장 더 붙는다(오렌지 원·숫자·JAM 캡슐, 아래에 안내 문장).
 */

/** 칩 줄 높이 — 칩 규격(ListRowChip과 같은 md: 12px 글자 줄높이 16px + 세로 패딩 2px×2 = 20px). 칩 크기를 바꾸면 같이 바꾼다. */
const CHIP_ROW_HEIGHT = 20;
/** 카드 1칸 이동 시간 */
const STEP_MOVE_MS = 340;
/** 플리킹 판정 — 거리(px) / 속도(px·ms). 서비스 BottomSheet 드래그 임계값의 수평 버전 */
const DRAG_DISTANCE_THRESHOLD = 120;
const DRAG_VELOCITY_THRESHOLD = 0.5;
/** 속도 계산에 쓰는 최근 샘플 구간 */
const VELOCITY_SAMPLE_WINDOW_MS = 120;

/** 이웃 카드 가로 간격 = 카드 폭 × 이 비율 */
const NEIGHBOR_OFFSET_RATIO = 0.6;
/** 이웃 카드 Y축 회전 각도 */
const NEIGHBOR_ROTATE_DEG = 34;
/** 이웃 카드 깊이(뒤로 밀기) */
const NEIGHBOR_DEPTH_PX = 130;
/** 이웃 카드 축소 비율 */
const NEIGHBOR_SCALE = 0.84;
/** 이웃 카드 투명도 */
const NEIGHBOR_OPACITY = 0.68;

/** 화면에는 보이지 않고 보조기술만 읽는 영역 */
const SR_ONLY_STYLE: CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  margin: -1,
  padding: 0,
  overflow: 'hidden',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
  border: 0,
};

/** 렌더 목록의 카드 한 장 — 배지 카드(`badge`), «전체 보기» 카드(`more`), 맨 마지막 JAM 카드(`jam`) */
interface RenderCard {
  key: string;
  kind: 'badge' | 'more' | 'jam';
  item?: BadgeRevealItem;
  foldedCount?: number;
}

/** moreMessage prop은 문자열 또는 (잔여 개수) => 문자열 */
function resolveMoreMessage(message: string | ((count: number) => string), count: number) {
  return typeof message === 'function' ? message(count) : message;
}

const FALLBACK_ICON = (
  <svg
    width="72" height="72" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.5"
    style={{ color: 'var(--muted)' }}
    aria-hidden="true"
  >
    <circle cx="12" cy="8" r="5" />
    <path d="M3 20c0-4 4-7 9-7s9 3 9 7" />
  </svg>
);

/**
 * 활성 카드 기준 상대 위치.
 * 0..n-1로 접은 뒤 n/2를 **초과**할 때만 음수로 뒤집는다(양수 우선).
 * n=2에서 나머지 한 장이 왼쪽(-1)이 아니라 오른쪽(+1)에 서는 이유가 이 "초과" 비교다.
 */
function relativeOffset(index: number, active: number, count: number) {
  if (count <= 1) return index - active;
  let rel = (index - active) % count;
  if (rel < 0) rel += count;
  if (rel > count / 2) rel -= count;
  return rel;
}

/**
 * @summary 배지를 얻은 순간 카드를 3D로 넘겨 보는 전체 화면 캐러셀이다. 배지 획득 연출과 보류 아이템 배지 고르기에서 쓴다.
 */
export function BadgeRevealCarousel({
  open,
  items = [],
  moreCount = 0,
  jam,
  contained = false,
  index,
  onMoreClick,
  onClose,
  cardWidth = 292,
  cardHeight,
  closeLabel = '닫기',
  moreLabel = '전체 보기',
  moreMessage = (n) => `배지 ${n}개를 더 획득했어요`,
  /**
   * 반복 획득 «×N»을 보조기술이 읽을 문구. 필 자체는 숫자 기호라 낭독에 적합하지 않다.
   * moreMessage와 같은 규약(문자열 또는 (횟수) => 문자열)이고, 서비스는 i18n 사전에서 주입한다.
   */
  earnCountMessage = (n) => `${n}번 획득했어요`,
  ariaLabel = '획득한 배지',
  /** 선택 모드 — 중앙 카드 하단에 토글을 둔다 */
  selectable = false,
  /** 선택된 항목 id 목록(제어) */
  selectedIds = [],
  /** 토글 클릭 — 항목 id를 넘긴다 */
  onToggleSelect,
  selectLabel = '고르기',
  selectedLabel = '골랐어요',
  /** 더 고를 수 없는 상태 — 안 고른 카드의 토글이 aria-disabled가 된다 */
  selectionFull = false,
  /** 오버레이 위·아래 슬롯 */
  header = null,
  footer = null,
  /** 닫기 버튼과 Escape를 함께 막는다 */
  closeDisabled = false,
  className = '',
  style = {},
}: BadgeRevealCarouselProps) {
  const reduced = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const dragStartRef = useRef(0);
  const draggingRef = useRef(false);
  const velocitySamplesRef = useRef<{ t: number; x: number }[]>([]);
  /** document 레벨 화살표 핸들러가 참조하는 최신 핸들러 (아래 Escape 이펙트에서 사용) */
  const arrowHandlerRef = useRef<((e: { key: string; preventDefault: () => void }) => void) | null>(null);
  /** document 레벨 Escape 핸들러가 참조하는 최신 closeDisabled */
  const closeDisabledRef = useRef(closeDisabled);

  const [dragX, setDragX] = useState(0);

  const height = cardHeight ?? Math.round(cardWidth * 1.34);
  const hasSlots = header != null || footer != null;
  const hasJam = jam != null;
  const selectedSet = useMemo(() => new Set<string | undefined>(selectedIds), [selectedIds]);

  /**
   * 렌더할 카드 목록 — 배지 N장 + (잔여가 있으면) 전체 보기 카드 1장 + (`jam`이 있으면) 맨 뒤 JAM 카드 1장.
   * 같은 배지(`id`)가 여러 번 들어오면 첫 등장 자리에서 한 장으로 접고, 접힌 수는
   * `earnCount`에 반영한다 — 이미 기록된 회차가 더 크면 그쪽이 사실이라 그대로 둔다.
   */
  const cards = useMemo(() => {
    const list: RenderCard[] = [];
    const indexById = new Map();
    items.forEach((item, i) => {
      const id = item?.id;
      const seenAt = id != null ? indexById.get(id) : undefined;
      if (seenAt != null) {
        const seen = list[seenAt];
        const folded = (seen.foldedCount ?? 1) + 1;
        list[seenAt] = { ...seen, foldedCount: folded };
        return;
      }
      if (id != null) indexById.set(id, list.length);
      list.push({ key: `badge-${id ?? i}`, kind: 'badge', item, foldedCount: 1 });
    });
    if (moreCount > 0) list.push({ key: 'more', kind: 'more' });
    if (hasJam) list.push({ key: 'jam', kind: 'jam' });
    return list;
  }, [items, moreCount, hasJam]);

  const count = cards.length;
  const canFlick = count > 1 && !contained;

  /* 활성 카드 위치.
     중앙 카드는 두 상황에서 첫 카드(0번)로 돌아와야 한다.
       (1) 카드 수가 바뀔 때 — 열린 채로 목록이 교체되어도 인덱스가 범위를 벗어나지 않게.
       (2) 오버레이가 새로 열릴 때 — 카드 수가 직전과 같아도 "획득 순서 그대로 첫 배지부터".
     (1)은 위치를 "어떤 구성에서 정한 값인지"(token)와 함께 들고 다니다가 구성이 달라지면
     저장값을 무시하고 0으로 파생시켜 처리한다(이펙트 없이 렌더 중 파생). */
  const navToken = count;
  const [nav, setNav] = useState({ token: navToken, index: 0 });

  /* (2) 재오픈 리셋. token만으로는 카드 수가 같은 재오픈(1개 → 1개, 3개 → 3개)에서 직전
     인덱스가 그대로 살아난다 — 20260824_001에서 스핀을 제거하기 전에는 phase 전환이 token을
     갈아치우며 우연히 이 역할을 겸하고 있었다. 이펙트에서 setState하면 렌더가 한 번 더
     커밋되므로, React 공식 "렌더 중 상태 조정" 패턴으로 open 변화를 직접 감지한다.
     https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes */
  const [prevOpen, setPrevOpen] = useState(open);
  if (prevOpen !== open) {
    setPrevOpen(open);
    if (open) setNav({ token: navToken, index: 0 });
  }

  const active = index != null ? ((Math.trunc(index) % count) + count) % count : nav.token === navToken ? nav.index : 0;

  const step = useCallback(
    (dir: number) => {
      if (!canFlick) return;
      setNav((prev) => {
        const base = prev.token === navToken ? prev.index : 0;
        return { token: navToken, index: (base + dir + count) % count };
      });
    },
    [canFlick, count, navToken]
  );

  /* Escape 닫기 + 화살표 전환 + 포커스 트랩 (BottomSheet·ModalToast와 동일 패턴) */
  useEffect(() => {
    if (!open || contained) return;
    const prevFocused = typeof document !== 'undefined' ? (document.activeElement as HTMLElement | null) : null;
    // 닫기 버튼은 카드마다 있다 — 처음 포커스는 중앙 카드의 닫기 버튼으로 간다.
    stageRef.current?.querySelector<HTMLElement>('[aria-hidden="false"] [data-reveal-close] button')?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (!closeDisabledRef.current) onClose?.();
        return;
      }
      // 20260823_007: 화살표 전환은 스테이지가 아니라 document에서 받는다. 오버레이가 열리면
      // 초기 포커스가 닫기 버튼으로 가는데, 스테이지에 onKeyDown을 걸어두면 Tab으로 스테이지에
      // 포커스를 옮기기 전까지 좌우 키가 먹지 않았다(개선 리뷰 3번). 스테이지 핸들러는 제거해
      // 중복 step 호출이 생기지 않게 한다.
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        arrowHandlerRef.current?.(e);
        return;
      }
      if (e.key !== 'Tab') return;
      // aria-hidden 카드(이웃 카드) 안의 버튼은 포커스 대상이 아니다 — 선택 모드의 토글이 카드마다 있어 걸러야 한다.
      const focusable = Array.from(
        rootRef.current?.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        ) ?? []
      ).filter((el) => !el.closest('[aria-hidden="true"]'));
      if (focusable.length === 0) {
        e.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      prevFocused?.focus?.();
    };
  }, [open, contained, onClose]);

  /* 카드별 상대 위치.
     카드가 5장 이상이면 |rel| >= 2가 "숨김 링"이 되어(opacity 0) 순환할 때 반대편으로
     건너뛰는 이동이 화면에 보이지 않는다. 3~4장일 때는 숨김 링이 없어 순환하는 한 장이
     중앙 카드 뒤로 가로질러 이동하는데, 이 경우까지 없애려면 렌더 중 이전 rel을 참조해야 해
     (ref 읽기) 오히려 규칙 위반이므로 그대로 둔다 — 뒤쪽(zIndex 낮음·축소·반투명)으로
     지나가 시각적 부담이 크지 않다. */
  const layout = cards.map((card, i) => ({ ...card, rel: relativeOffset(i, active, count) }));
  /** 중앙 카드 — 아래 라이브 리전이 이 카드의 텍스트를 읽는다 */
  const center = layout.find((card) => card.rel === 0);

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (!canFlick) return;
    // 닫기 버튼·CTA 위에서 시작한 포인터는 드래그로 가로채지 않는다.
    // (setPointerCapture가 click 대상을 스테이지로 가져가 버튼이 눌리지 않는 문제 방지)
    if ((e.target as Element | null)?.closest?.('button')) return;
    draggingRef.current = true;
    dragStartRef.current = e.clientX;
    velocitySamplesRef.current = [{ t: e.timeStamp, x: e.clientX }];
    e.currentTarget.setPointerCapture?.(e.pointerId);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!draggingRef.current) return;
    const delta = e.clientX - dragStartRef.current;
    const limit = cardWidth * NEIGHBOR_OFFSET_RATIO;
    setDragX(Math.max(-limit, Math.min(limit, delta)));

    velocitySamplesRef.current.push({ t: e.timeStamp, x: e.clientX });
    const cutoff = e.timeStamp - VELOCITY_SAMPLE_WINDOW_MS;
    velocitySamplesRef.current = velocitySamplesRef.current.filter((s) => s.t >= cutoff);
  }

  function handlePointerUp() {
    if (!draggingRef.current) return;
    draggingRef.current = false;

    const samples = velocitySamplesRef.current;
    let velocity = 0;
    if (samples.length >= 2) {
      const first = samples[0];
      const last = samples[samples.length - 1];
      const dt = last.t - first.t;
      if (dt > 0) velocity = (last.x - first.x) / dt;
    }
    velocitySamplesRef.current = [];

    const distance = dragX;
    setDragX(0);
    if (distance <= -DRAG_DISTANCE_THRESHOLD || velocity <= -DRAG_VELOCITY_THRESHOLD) step(1);
    else if (distance >= DRAG_DISTANCE_THRESHOLD || velocity >= DRAG_VELOCITY_THRESHOLD) step(-1);
  }

  function handleKeyDown(e: { key: string; preventDefault: () => void }) {
    if (!canFlick) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      step(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      step(-1);
    }
  }

  /* 화살표 핸들러를 ref에 최신 상태로 보관 — 위 document 리스너가 매 렌더 재구독하지 않도록.
     (handleKeyDown 선언 이후에 두어야 no-use-before-declare에 걸리지 않는다) */
  useEffect(() => {
    arrowHandlerRef.current = handleKeyDown;
    closeDisabledRef.current = closeDisabled;
  });

  /* 닫기 버튼이나(선택 모드에서는) 토글에 포커스가 있는 채로 카드를 넘기면 포커스가 aria-hidden 카드에 남는다 —
     새 중앙 카드의 같은 종류 버튼으로 옮긴다. 그 버튼들에 포커스가 없었다면 건드리지 않는다. */
  useEffect(() => {
    const focused = document.activeElement;
    if (!focused || !focused.closest('[aria-hidden="true"]')) return;
    const onCloseButton = focused.closest('[data-reveal-close]') != null;
    const onToggle = selectable && focused.hasAttribute?.('data-select-toggle');
    if (!onCloseButton && !onToggle) return;
    const selector = onCloseButton ? '[aria-hidden="false"] [data-reveal-close] button' : '[aria-hidden="false"] [data-select-toggle]';
    stageRef.current?.querySelector<HTMLElement>(selector)?.focus();
  }, [active, selectable]);

  if (!open) return null;
  // 배지 0개 — 캐러셀을 노출하지 않는다.
  if (count === 0) return null;

  const cardBaseStyle = {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: cardWidth,
    height,
    marginTop: -height / 2,
    marginLeft: -cardWidth / 2,
    boxSizing: 'border-box',
    // 카드 면은 블랙이다(티켓 20261130_1443, 사용자 지시 2026-11-30). 챕터 게이지 카드와 같은 면이라 새 토큰이 없다.
    // 바탕 위 글자·선 값(-on-page, 밝은 값)을 카드에 직접 지정해 서비스 바탕 래퍼(`data-page-base`) 밖에서도 같게 그린다.
    // 카드 안의 연한 면(칩 등)은 래퍼의 «연한 면» 규칙이 자기 글자를 어두운 값으로 되돌린다.
    '--foreground': 'var(--foreground-on-page)',
    '--muted': 'var(--muted-on-page)',
    '--link': 'var(--foreground-on-page)',
    '--border': 'var(--border-on-page)',
    background: 'var(--chapter-card-bg)',
    borderRadius: 'var(--radius-2xl)',
    overflow: 'hidden',
    transformStyle: 'preserve-3d',
    backfaceVisibility: 'hidden',
    willChange: 'transform, opacity',
  } as CSSProperties;

  return (
    <div
      ref={rootRef}
      className={['ds-badge-reveal', className].filter(Boolean).join(' ')}
      role={contained ? 'group' : 'dialog'}
      aria-modal={contained ? undefined : 'true'}
      aria-label={ariaLabel}
      style={{
        position: contained ? 'absolute' : 'fixed',
        inset: 0,
        zIndex: contained ? 0 : 60,
        ...(contained
          ? null
          : {
              background: 'var(--backdrop)',
              backdropFilter: 'blur(var(--scrim-blur))',
              WebkitBackdropFilter: 'blur(var(--scrim-blur))',
            }),
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        // 슬롯이 있으면 헤더 / 스테이지 / 푸터를 세로로 쌓는다(없으면 이전 배치 그대로 정중앙).
        ...(hasSlots ? { flexDirection: 'column', alignItems: 'stretch', justifyContent: 'flex-start' } : null),
        overflow: 'hidden',
        fontFamily: 'var(--font-family-base)',
        ...style,
      }}
    >
      {/* 중앙 카드 텍스트 공지.
          화살표·스와이프로 중앙 카드가 바뀌면 이 노드의 내용만 교체되므로 스크린리더가
          변경을 읽는다. 카드 DOM은 순환하며 노드가 옮겨다녀 라이브 리전으로 쓸 수 없다.
          등급 텍스트는 `<RarityBadge>`가 아니라 `getRarityLabel()`로 얻는다 — RarityBadge는
          common일 때 시각적 칩을 렌더하지 않으므로(20260827_024) 여기서 그대로 재사용하면
          common 등급에서 라이브 리전이 등급을 아예 공지하지 못한다(20260904_1502 회귀).
          rarity를 `?? 'common'`으로 접지 않는다 — null은 "등급이 존재하지 않음"(무한레벨형)이라
          getRarityLabel이 null을 돌려주고 등급 낭독이 생략된다(20260905_0030). undefined는
          그대로 common으로 낭독된다. */}
      <div aria-live="polite" aria-atomic="true" style={SR_ONLY_STYLE}>
        {center?.kind === 'badge' && (
          <>
            {/* 등급이 없는 배지(레벨형)는 등급 대신 레벨을 읽는다 — 20260905_0038 B.
                둘 다 없으면 이름부터 읽는다(빈 문자열이 아니라 아예 생략된다). */}
            {center.item?.level != null
              ? `Lv.${center.item.level}`
              : getRarityLabel(center.item?.rarity)}{' '}
            {center.item?.name}.{' '}
            {Math.max(center.item?.earnCount ?? 1, center.foldedCount ?? 1) > 1 && (
              <>
                {resolveMoreMessage(
                  earnCountMessage,
                  Math.max(center.item?.earnCount ?? 1, center.foldedCount ?? 1)
                )}.{' '}
              </>
            )}
            {center.item?.description}
          </>
        )}
        {center?.kind === 'more' && resolveMoreMessage(moreMessage, moreCount)}
        {center?.kind === 'jam' && jam?.message}
      </div>

      {header != null && (
        <div style={{ position: 'relative', zIndex: 30, flex: '0 0 auto', width: '100%' }}>{header}</div>
      )}

      {/* 슬롯이 있을 때만 스테이지를 감싸는 가운데 영역 — 남는 세로 공간에서 스테이지를 중앙에 둔다. */}
      <MiddleRegion enabled={hasSlots}>
      {/* 스테이지 — 3D 원근의 기준. 카드는 이 안에서만 변환된다. */}
      <div
        ref={stageRef}
        role="group"
        aria-roledescription="carousel"
        aria-label={ariaLabel}
        tabIndex={canFlick ? 0 : -1}
        /* onKeyDown은 여기 두지 않는다 — 화살표는 document 리스너가 처리한다(위 이펙트 참조).
           양쪽에 걸면 스테이지 포커스 상태에서 이벤트가 버블링돼 step이 두 번 호출된다. */
        onPointerDown={canFlick ? handlePointerDown : undefined}
        onPointerMove={canFlick ? handlePointerMove : undefined}
        onPointerUp={canFlick ? handlePointerUp : undefined}
        onPointerCancel={canFlick ? handlePointerUp : undefined}
        style={{
          position: 'relative',
          width: '100%',
          height,
          perspective: reduced ? undefined : '1100px',
          perspectiveOrigin: '50% 50%',
          touchAction: canFlick ? 'pan-y' : 'auto',
          outline: 'none',
        }}
      >
        {layout.map(({ key, kind, item, rel, foldedCount }) => {
          const distance = Math.abs(rel);
          const visible = distance <= 1;
          const isCenter = rel === 0;
          const offsetX = rel * cardWidth * NEIGHBOR_OFFSET_RATIO + (visible ? dragX : 0);
          const transform = reduced
            ? `translate3d(${offsetX}px, 0, 0)`
            : `translate3d(${offsetX}px, 0, ${-distance * NEIGHBOR_DEPTH_PX}px)` +
              ` rotateY(${-rel * NEIGHBOR_ROTATE_DEG}deg)` +
              ` scale(${isCenter ? 1 : NEIGHBOR_SCALE})`;

          // 드래그 중(dragX !== 0)에는 손가락을 그대로 따라와야 하므로 이동 트랜지션을 끈다.
          // 모션 축소 설정이면 이동 자체를 애니메이션하지 않고 페이드만 남긴다.
          const noTransformTransition = dragX !== 0 || reduced;

          return (
            <div
              key={key}
              aria-hidden={!isCenter}
              style={{
                ...cardBaseStyle,
                transform,
                opacity: visible ? (isCenter ? 1 : NEIGHBOR_OPACITY) : 0,
                zIndex: 10 - distance,
                pointerEvents: isCenter ? 'auto' : 'none',
                transition: [
                  noTransformTransition ? null : `transform ${STEP_MOVE_MS}ms var(--ease-smooth-out)`,
                  `opacity ${reduced ? 200 : STEP_MOVE_MS}ms var(--ease-out)`,
                ]
                  .filter(Boolean)
                  .join(', '),
              }}
            >
              {kind === 'badge' && (
                <BadgeCard item={item} foldedCount={foldedCount} cardWidth={cardWidth} selectable={selectable} />
              )}
              {kind === 'badge' && selectable && (
                <SelectionLayer
                  selected={selectedSet.has(item?.id)}
                  isCenter={isCenter}
                  full={selectionFull}
                  reduced={reduced}
                  selectLabel={selectLabel}
                  selectedLabel={selectedLabel}
                  onToggle={() => onToggleSelect?.(item?.id as string)}
                />
              )}
              {kind === 'more' && (
                <MoreCard count={moreCount} label={moreLabel} message={moreMessage} onClick={onMoreClick} />
              )}
              {kind === 'jam' && jam && <JamCard value={jam.value} cardWidth={cardWidth} />}
              {/* 닫기 — 카드마다 자기 버튼이 카드 안 오른쪽 위에 있어 카드와 함께 움직인다(티켓 20261130_1423).
                  이웃 카드는 aria-hidden·pointer-events none이라 눌리지도 포커스되지도 않는다. */}
              {!contained && (
                <div data-reveal-close="" style={{ position: 'absolute', top: 4, right: 4, zIndex: 2 }}>
                  <IconButton
                    icon="close"
                    label={closeLabel}
                    surface="dark"
                    disabled={closeDisabled}
                    tabIndex={isCenter ? 0 : -1}
                    onClick={closeDisabled ? undefined : onClose}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
      </MiddleRegion>

      {footer != null && (
        <div style={{ position: 'relative', zIndex: 30, flex: '0 0 auto', width: '100%' }}>{footer}</div>
      )}

      <style>{`
        @keyframes ds-badge-reveal-in {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
      `}</style>
    </div>
  );
}

/**
 * 이미지 정사각 한 변 = 카드 폭 × 이 비율. 카드 높이(폭×1.34)가 아니라 **카드 폭 기준**인 이유는
 * 캐러셀 원 설계가 "모든 카드는 고정 크기 사각 박스"(cardBaseStyle의 width/height 상수)이기
 * 때문이다 — 카드마다 이미지가 남는 세로 공간을 흡수해 키가 달라지는 가변 높이 재설계는
 * 이 전제를 깬다(20260908_2008 2차 시도). 대신 이미지 자체를 고정 크기로 박고
 * `justifyContent:'center'`가 콘텐츠 블록 전체를 카드 중앙에 배치하게 해, 텍스트가 짧으면
 * 블록이 작아지고 카드 상하로 여백이 고르게 분산되도록 한다.
 */
const IMAGE_SIZE_RATIO = 0.58;
/** 선택 모드의 이미지 비율 — 토글 자리(SELECT_RESERVE_PX)를 비운 만큼 줄인다 */
const SELECT_IMAGE_SIZE_RATIO = 0.5;
/** 선택 모드에서 카드 아래쪽에 비우는 높이(px) — 토글(44px) + 위아래 여백 */
const SELECT_RESERVE_PX = 72;
/** 잠금 타일 크기 — 이미지 영역(imageSize) 대비 비율. 선택 모드에서 0.5 × 0.8 = 카드 폭의 0.4 */
const LOCK_TILE_RATIO = 0.8;

/** 배지 카드 — 이미지 → 칩 줄(등급 또는 Lv.N, ×N) → 이름 → 설명(3줄) */
function BadgeCard({ item, foldedCount = 1, cardWidth, selectable = false }: { item?: BadgeRevealItem; foldedCount?: number; cardWidth: number; selectable?: boolean }) {
  const locked = item?.locked === true;
  // 잠긴 개체는 어떤 배지인지 알 수 있는 그림을 아예 그리지 않는다(서버도 값을 내리지 않는다).
  const imageUrl = locked ? null : item?.imageUrl;
  // 선택 모드는 아래 72px를 토글 자리로 비우므로 이미지를 줄여 이름 2줄까지 들어가게 한다.
  const imageSize = Math.round(cardWidth * (selectable ? SELECT_IMAGE_SIZE_RATIO : IMAGE_SIZE_RATIO));
  const level = item?.level ?? null;
  // 기록된 회차와 접힌 장수 중 큰 쪽이 사실이다(회차는 카드 장수보다 많을 수 있다).
  const earnCount = Math.max(item?.earnCount ?? 1, foldedCount);
  return (
    <div
      /* 같은 내용을 캐러셀의 라이브 리전이 읽는다 — 여기까지 읽히면 두 번 들린다 */
      aria-hidden="true"
      style={{
        width: '100%',
        height: '100%',
        boxSizing: 'border-box',
        padding: 'var(--spacing-24)',
        // 선택 모드: 카드 아래쪽 72px는 토글 자리다(SelectionLayer)
        paddingBottom: selectable ? `calc(var(--spacing-24) + ${SELECT_RESERVE_PX}px)` : undefined,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        // 이미지가 maxHeight에 걸려 슬랙이 남을 때 위로 쏠리지 않도록 세로 중앙 정렬
        justifyContent: 'center',
        gap: 'var(--spacing-12)',
        // 카드 자리는 그대로 두고 내용만 채워지는 짧은 페이드 (전체 화면 크로스페이드 아님)
        animation: 'ds-badge-reveal-in 220ms var(--ease-out) both',
      }}
    >
      {/* 이미지 — 카드 폭 비례 고정 정사각(IMAGE_SIZE_RATIO). growable(flex:'1 1 auto')이
          아니라 flex:'0 0 auto'인 이유: 남는 공간을 흡수해 채우던 이전 구조는 짧은 텍스트
          카드에서도 이미지가 최대치까지 커져 그 아래에 빈 공간이 그대로 남았다(1차 시도
          FAIL — cap만 낮춰도 flex가 남는 공간을 다시 카드 상하로 재분배할 뿐 사라지지
          않았다). 이미지를 고정 크기로 박으면 콘텐츠 블록 전체 높이가 텍스트 길이를 그대로
          반영하고, `justifyContent:'center'`가 그 블록을 카드 중앙에 놓아 여백이 상하로
          고르게 분산된다.
          텍스트(등급·이름·설명)는 flexShrink:0이라 절대 눌리지 않는다 — 20260824: 이름 2행 +
          설명 3행일 때 마지막 행이 잘리던 문제 수정. */}
      <div
        style={{
          flex: '0 0 auto',
          width: imageSize,
          height: imageSize,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {locked ? (
          /* 잠금 타일 — 차분한 중립 타일. 등급 색·그라데이션·글로우를 더하지 않는다(등급은 칩 하나로만 전달).
             자물쇠는 장식이라 카드 전체의 aria-hidden에 맡기고 라이브 리전이 읽는다. */
          <LockedTile size={Math.round(imageSize * LOCK_TILE_RATIO)} />
        ) : imageUrl ? (
          <img
            src={imageUrl}
            alt={item?.name ?? ''}
            style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
          />
        ) : (
          FALLBACK_ICON
        )}
      </div>

      {/* 칩 줄 — 등급 또는 Lv.N이 한 개, 반복 획득이면 그 옆에 ×N.
          `minHeight`로 자리를 고정한다: 등급이 common이라 칩이 안 그려지는 카드와 그려지는
          카드가 섞여도 아래 이름·설명의 y가 흔들리지 않는다(이미지가 먼저 양보하는 규칙 유지). */}
      {/* 칩은 연한 면(--default-soft·--surface) 위에 놓이므로 이 줄 안의 글자 값은 어두운 값(-on-surface)으로 되돌린다 — 카드가 검정이어도 칩 글자가 읽힌다. */}
      <div
        style={{
          flexShrink: 0,
          minHeight: CHIP_ROW_HEIGHT,
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--spacing-8)',
          '--foreground': 'var(--foreground-on-surface)',
          '--border': 'var(--border-on-surface)',
        } as CSSProperties}
      >
        {level != null ? <BadgeLevelChip level={level} size="md" /> : <RarityBadge rarity={item?.rarity} size="md" />}
        {earnCount > 1 && (
          <span
            className="leading-none font-bold"
            style={{
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              minWidth: 18, height: 18, padding: '0 4px',
              borderRadius: 'var(--radius-full)',
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              fontSize: 'var(--text-xs)',
              color: 'var(--foreground)',
            }}
          >
            ×{earnCount}
          </span>
        )}
      </div>

      <p
        className="font-bold leading-tight"
        style={{
          margin: 0,
          width: '100%',
          flexShrink: 0,
          textAlign: 'center',
          fontSize: 'var(--text-2xl)',
          color: 'var(--foreground)',
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
          wordBreak: 'keep-all',
        }}
      >
        {item?.name}
      </p>

      <p
        style={{
          margin: 0,
          width: '100%',
          flexShrink: 0,
          textAlign: 'center',
          fontSize: 'var(--text-sm)',
          lineHeight: 'var(--text-sm--line-height)',
          color: 'var(--muted)',
          display: '-webkit-box',
          WebkitLineClamp: 3,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
          wordBreak: 'keep-all',
          whiteSpace: 'pre-line',
        }}
      >
        {item?.description}
      </p>
    </div>
  );
}

/** JAM 로고 원본 크기(ChapterGaugeCard와 같은 글리프) */
const LOGO_VIEWBOX_W = 2610;
const LOGO_VIEWBOX_H = 865;
const LOGO_KEYS = ['J', 'a', 'm'] as const;
/** JAM 카드 — 로고 캡슐 안 워드마크 폭(px) */
const JAM_WORDMARK_WIDTH_PX = 48;
/** JAM 카드 — 숫자 글자 크기 상한 = 원 지름 × 이 비율(3자리일 때 지름 170px 기준 약 56px) */
const JAM_NUMBER_SIZE_RATIO = 0.33;
/** JAM 카드 — 숫자가 차지할 수 있는 폭 = 원 지름 × 이 비율. 굵은 숫자 글자 하나의 폭은 글자 크기의 약 0.62배로 어림한다 */
const JAM_NUMBER_MAX_WIDTH_RATIO = 0.8;
const JAM_NUMBER_CHAR_WIDTH_EM = 0.62;

/**
 * 맨 마지막 JAM 카드 — 오렌지 원 안에 검정 굵은 숫자와 JAM 로고 캡슐만 그린다(아래 안내 문장은 화면에 그리지 않는다, 티켓 20261130_1443).
 * 오렌지는 챕터 게이지 채움과 같은 `--capsule-fill`, 숫자·캡슐 면은 `--capsule-track`이다. 숫자가 길어지면(4자리 이상) 원 안에 들어가게 글자를 줄인다.
 * 숫자와 문장(`jam.message`)은 캐러셀의 라이브 리전이 문장으로 읽으므로 카드 안은 aria-hidden이다.
 */
function JamCard({ value, cardWidth }: { value: string; cardWidth: number }) {
  const circle = Math.round(cardWidth * IMAGE_SIZE_RATIO);
  const numberSize = Math.floor(
    Math.min(circle * JAM_NUMBER_SIZE_RATIO, (circle * JAM_NUMBER_MAX_WIDTH_RATIO) / (Math.max(value.length, 1) * JAM_NUMBER_CHAR_WIDTH_EM))
  );
  return (
    <div
      aria-hidden="true"
      style={{
        width: '100%',
        height: '100%',
        boxSizing: 'border-box',
        padding: 'var(--spacing-24)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        animation: 'ds-badge-reveal-in 220ms var(--ease-out) both',
      }}
    >
      <div
        style={{
          flex: '0 0 auto',
          width: circle,
          height: circle,
          borderRadius: 'var(--radius-full)',
          background: 'var(--capsule-fill)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 'var(--spacing-12)',
        }}
      >
        <span
          className="font-black leading-none tabular-nums"
          style={{ fontSize: numberSize, color: 'var(--capsule-track)', whiteSpace: 'nowrap' }}
        >
          {value}
        </span>
        <span
          style={{
            display: 'flex',
            padding: 'var(--spacing-4) var(--spacing-16)',
            borderRadius: 'var(--radius-full)',
            background: 'var(--capsule-track)',
            color: 'var(--snow)',
          }}
        >
          <svg
            focusable="false"
            width={JAM_WORDMARK_WIDTH_PX}
            height={(JAM_WORDMARK_WIDTH_PX * LOGO_VIEWBOX_H) / LOGO_VIEWBOX_W}
            viewBox={`0 0 ${LOGO_VIEWBOX_W} ${LOGO_VIEWBOX_H}`}
            fill="currentColor"
            style={{ display: 'block' }}
          >
            {LOGO_KEYS.map((k) => (
              <path key={k} d={LOGO_GLYPHS[k].d} fillRule={LOGO_GLYPHS[k].evenodd ? 'evenodd' : undefined} />
            ))}
          </svg>
        </span>
      </div>
    </div>
  );
}

/**
 * 11번째 "전체 보기" 카드.
 * 시각 구성(중앙 정렬 / 원형 아이콘 / 메시지 / pill CTA)은 feedback/ModalToast를 참조했지만,
 * ModalToast는 도입 보류 컴포넌트(20260820_010)라 import하지 않고 카드 안에 직접 구현한다.
 */
function MoreCard({ count, label, message, onClick }: { count: number; label: string; message: string | ((count: number) => string); onClick?: () => void }) {
  // 문구는 서비스가 i18n 사전에서 주입할 수 있어야 하므로 prop으로 받는다(20260823_007 개선 리뷰 5번).
  const text = resolveMoreMessage(message, count);
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        boxSizing: 'border-box',
        padding: 'var(--spacing-24)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 'var(--spacing-16)',
        textAlign: 'center',
        animation: 'ds-badge-reveal-in 220ms var(--ease-out) both',
      }}
    >
      <div
        style={{
          width: 56,
          height: 56,
          borderRadius: 'var(--radius-full)',
          background: 'var(--accent)',
          color: 'var(--accent-foreground)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <svg
          viewBox="0 0 24 24" width={26} height={26} fill="none"
          stroke="currentColor" strokeWidth={2.5} strokeLinecap="round"
          aria-hidden="true"
        >
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      </div>

      {/* 문구는 캐러셀의 라이브 리전이 읽는다(중복 낭독 방지). 버튼은 그대로 접근 대상이다. */}
      <p aria-hidden="true" style={{ margin: 0, fontSize: 'var(--text-base)', color: 'var(--foreground)' }}>
        {text}
      </p>

      <button
        type="button"
        onClick={onClick}
        className="font-semibold"
        style={{
          padding: '10px 24px',
          borderRadius: 'var(--radius-full)',
          background: 'var(--accent)',
          color: 'var(--accent-foreground)',
          fontSize: 'var(--text-sm)',
          fontFamily: 'var(--font-family-base)',
          cursor: 'pointer',
        }}
      >
        {label}
      </button>
    </div>
  );
}

/** 슬롯이 있을 때만 스테이지를 감싸는 가운데 영역. 없으면 스테이지가 오버레이의 직계 자식이다(이전 DOM 그대로). */
function MiddleRegion({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  if (!enabled) return children;
  return (
    <div
      style={{
        flex: '1 1 auto',
        minHeight: 0,
        width: '100%',
        display: 'flex',
        alignItems: 'center',
      }}
    >
      {children}
    </div>
  );
}

/** 선택 표시(링 + 체크 칩)가 나타나고 사라지는 시간 — 모션 토큰 --duration-quick(150ms)과 같다 */
const SELECT_MARK_TRANSITION = 'opacity var(--duration-quick) var(--ease-out), transform var(--duration-quick) var(--ease-out)';

/**
 * 선택 모드의 카드 위 요소 — 안쪽 링, 체크 칩, (중앙 카드만) 토글 버튼.
 * `BadgeCard`는 aria-hidden이라 토글을 그 안에 두면 보조기술이 못 찾는다 — 그래서 카드 DOM 안이되 BadgeCard 밖에 둔다.
 * 링·체크 칩은 장식이라 aria-hidden이고, 선택 여부는 토글의 `aria-pressed`가 알린다.
 * 링은 `--link`(글자·선에 쓰는 색), 체크 칩 면은 `--accent`, 체크는 `--accent-foreground`다.
 */
function SelectionLayer({ selected, isCenter, full, reduced, selectLabel, selectedLabel, onToggle }: { selected: boolean; isCenter: boolean; full: boolean; reduced: boolean; selectLabel: string; selectedLabel: string; onToggle: () => void }) {
  const blocked = full && !selected;
  const markTransform = (on: boolean) => (reduced ? 'none' : `scale(${on ? 1 : 0.9})`);
  return (
    <>
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: 'var(--radius-2xl)',
          boxShadow: 'inset 0 0 0 2px var(--link)',
          opacity: selected ? 1 : 0,
          transform: markTransform(selected),
          transition: SELECT_MARK_TRANSITION,
          pointerEvents: 'none',
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: 12,
          left: 12,
          width: 28,
          height: 28,
          borderRadius: 'var(--radius-full)',
          background: 'var(--accent)',
          color: 'var(--accent-foreground)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: selected ? 1 : 0,
          transform: markTransform(selected),
          transition: SELECT_MARK_TRANSITION,
          pointerEvents: 'none',
        }}
      >
        <svg
          viewBox="0 0 24 24" width={16} height={16} fill="none"
          stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"
        >
          <polyline points="5 12.5 10 17.5 19 7" />
        </svg>
      </div>
      <div
        style={{
          position: 'absolute',
          left: 'var(--spacing-24)',
          right: 'var(--spacing-24)',
          bottom: 'var(--spacing-16)',
          // 더 고를 수 없는 카드는 흐리게 — Button의 native disabled는 쓰지 않는다(aria-disabled + 클릭 무시)
          opacity: blocked ? 0.4 : 1,
        }}
      >
        <Button
          variant={selected ? 'outline' : 'secondary'}
          fullWidth
          aria-pressed={selected}
          aria-disabled={blocked || undefined}
          data-select-toggle=""
          tabIndex={isCenter ? 0 : -1}
          onClick={() => {
            if (!isCenter || blocked) return;
            onToggle();
          }}
        >
          {selected ? selectedLabel : selectLabel}
        </Button>
      </div>
    </>
  );
}
