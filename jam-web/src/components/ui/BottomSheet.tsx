'use client'

import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { cssDurationMs } from '@/lib/motion'
import { pushBottomOverlay, pushMainScrollLock } from '@/lib/uiOverlay'

/** 포커스 트랩이 순환 대상으로 삼는 요소 셀렉터 — 비활성 상태는 제외한다. */
const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

interface BottomSheetProps {
  open: boolean
  onClose: () => void
  title?: string
  /**
   * 헤더 래퍼(핸들 아래, 제목을 감싸는 영역)의 클래스를 **전체 교체**한다 — 기본 클래스와
   * 병합하지 않는다(패딩 유틸리티가 같은 축에서 충돌하면 Tailwind 생성 순서에 결과가
   * 좌우되므로, 지정 시 기본값을 대체하는 편이 안전하다). 제목 위·아래 여백을 시트별로
   * 다르게 둬야 할 때(예: 개체 선택 시트가 배지 이름을 더 크게, 본문과의 간격은 더
   * 좁게 쓰는 경우) 사용한다.
   */
  headerClassName?: string
  /** 제목(`<h2>`)의 클래스를 **전체 교체**한다 — 위와 같은 이유로 병합하지 않는다. 기본은 크고 굵은 제목(20px 굵게, 행간 24px)이다. */
  titleClassName?: string
  children: ReactNode
  /** compact: 콘텐츠 높이만큼(최대 75vh) / full: 화면 대부분을 채우는 큰 디텐트 */
  detent?: 'compact' | 'full'
  /**
   * 스크롤 영역 밖, 시트 맨 아래에 항상 고정으로 보여줄 콘텐츠(주로 액션 버튼).
   *
   * `position: sticky`로 스크롤 영역 안에 붙이는 방식은 시도했으나 WebKit이
   * flex 컨테이너 안의 sticky를 안정적으로 지원하지 않아(자식이 flex item일 때
   * 레이아웃이 깨지는 알려진 버그) 콘텐츠가 겹쳐 보이거나 잘리는 문제가 있었다.
   * 대신 footer를 스크롤 영역과 완전히 분리된 형제 요소(shrink-0)로 두면
   * 순수 flexbox 레이아웃만으로 항상 화면에 보장되어 더 견고하다.
   */
  footer?: ReactNode
  /**
   * `detent="full"` 전용 — 화면 최상단에서 남길 여백(px). 지정하면 기본 `92dvh` 대신
   * `calc(100dvh - {topGapPx}px)`를 써서 TopNav를 살짝만(예: 20px) 남기고 화면 전체(탭바 포함)를
   * 덮는 시트를 만든다(배지 공유 미리보기처럼 이미지를 최대한 크게 보여줘야 하는 화면용).
   */
  topGapPx?: number
  /**
   * @deprecated 값과 무관하게 footer 아래 여백은 항상 `safe-area + 20px`다(티켓 20261110_2150, 캔버스 «JAM! 바텀시트»).
   * 예전에는 `'tabbar'`(기본)가 플로팅 탭바(16+64+12px) 위로 footer를 올렸으나 시트가 탭바를 덮으므로 한 값으로 합쳤다.
   * 호출부 호환을 위해 prop은 남겨 두며 후속 정리에서 지운다.
   */
  footerBottomInset?: 'tabbar' | 'safe-area'
  /**
   * 기본값 `true`는 콘텐츠 영역에 `overflow-y-auto`를 둔다. `false`로 두면
   * `overflow-hidden`으로 바뀐다 — 스크롤할 내용이 원래 없는 화면(예: 이미지 한 장짜리
   * 미리보기)에서 사용자가 실수로 살짝 드래그했을 때 iOS Safari가 그 제스처를 스크롤로
   * 인식해 동적 툴바를 접었다 펴며 `dvh` 기반 시트 높이가 스크롤할 때마다 커졌다 작아졌다
   * 하는 문제를 막는다.
   */
  contentScrollable?: boolean
  /**
   * 시트 면의 바탕(티켓 20261112_1629). `'card'`(기본)는 흰 면(`--card-bg`, footer는 `--surface`)이다.
   * `'background'`는 페이지 바탕색(`--background`)이라 안에 흰 카드를 올리는 화면(체크인 아이템 상세)에서 쓰고,
   * footer 띠도 같은 바탕을 따라 흰 띠가 혼자 남지 않는다.
   */
  panelTone?: 'card' | 'background'
}

/** footer의 padding-bottom(safe-area 제외분). 캔버스 기준 20px이다(티켓 20261110_2150). */
const FOOTER_PAD_BOTTOM_PX = 20

/** 시트 제목 기본 서체 — 크고 굵게(20px·굵은 글씨·행간 24px). 피그마 시안 asset 52:28, 티켓 20261110_2048. MODULAR `BottomSheet.jsx`와 같은 값이다. */
const TITLE_CLASS_DEFAULT = 'text-xl font-bold leading-6'

const DRAG_CLOSE_THRESHOLD = 120
/** 릴리즈 순간 하향 속도(px/ms)가 이 값을 넘으면 거리와 무관하게 닫는다(플릭 제스처). */
const DRAG_CLOSE_VELOCITY = 0.5
/** 릴리즈 속도 계산에 쓸 포인터 샘플을 이 시간(ms) 이내로만 유지한다. */
const VELOCITY_SAMPLE_WINDOW_MS = 100

/** 마운트 게이트 전용 — 구독할 외부 스토어가 없으므로 아무것도 하지 않는 subscribe. */
const subscribeNoop = () => () => {}

/** 드래그 중인 시트 요소의 현재 translateY(px)를 계산한다 — 스프링백 트랜지션이
 *  아직 진행 중일 때 재드래그를 시작해도 현재 화면상 위치에서 자연스럽게 이어지도록 한다. */
function getCurrentTranslateY(el: HTMLElement): number {
  const transform = window.getComputedStyle(el).transform
  if (!transform || transform === 'none') return 0
  const match = transform.match(/matrix\(([^)]+)\)/)
  if (!match) return 0
  const parts = match[1].split(',').map((v) => parseFloat(v.trim()))
  return parts.length >= 6 && Number.isFinite(parts[5]) ? parts[5] : 0
}

/**
 * @summary 화면 아래에서 올라와 끌어 내려 닫는 시트다. 배지 공유·합성·컬렉션 등 여러 화면에서 쓴다.
 */
export default function BottomSheet({
  open,
  onClose,
  title,
  headerClassName,
  titleClassName,
  children,
  detent = 'compact',
  footer,
  topGapPx,
  contentScrollable = true,
  panelTone = 'card',
}: BottomSheetProps) {
  const [dragY, setDragY] = useState(0)
  const draggingRef = useRef(false)
  /** 드래그 중에는 transform 트랜지션을 꺼야 손가락을 그대로 따라온다. 렌더에서 판단해야 하는
   *  값이라 ref를 그대로 읽으면 react-hooks/refs 위반이자 값이 바뀌어도 리렌더가 없어
   *  트랜지션이 갱신되지 않을 수 있다 — 포인터 핸들러의 즉시 가드용 ref는 그대로 두고,
   *  렌더용으로 같은 값을 state로도 들고 간다. */
  const [dragging, setDragging] = useState(false)
  const startYRef = useRef(0)
  const sheetRef = useRef<HTMLDivElement>(null)
  /** footer 박스 — 하단 점유 높이를 실측해 토스트에 신고하는 데 쓴다(20260826_005). */
  const footerRef = useRef<HTMLDivElement>(null)
  /** 드래그 시작 시점의 기준 translateY — 진행 중인 스프링백 트랜지션 위에서 재드래그해도
   *  현재 위치부터 이어지도록 한다(고정 200ms 트랜지션이 끝나기 전 재드래그 시 점프 방지). */
  const dragBaseRef = useRef(0)
  /** 릴리즈 속도 계산용 최근 포인터 샘플(timestamp, clientY). */
  const velocitySamplesRef = useRef<{ t: number; y: number }[]>([])

  // Panel reveal(07-panel-reveal.md) — 열림/닫힘 동안 DOM에 남아 있어야 하므로
  // "열린 상태(shown)"와 "닫힘 트랜지션 잔류(lingering)"를 분리한다.
  //  · 열 때: 먼저 닫힌 상태로 마운트 → 다음 프레임에 data-open=true (트랜지션 발화)
  //  · 닫을 때: data-open=false → --panel-close-dur 후 언마운트
  const [shown, setShown] = useState(false)
  const [lingering, setLingering] = useState(false)

  const hasFooter = Boolean(footer)
  const titleId = useId()

  // onClose는 대부분 호출부에서 인라인 화살표(`() => setOpen(false)`)로 넘어와 매 렌더 새
  // 아이덴티티를 가진다. 아래 포커스 트랩 effect의 의존성에 넣으면 시트가 열려 있는 동안
  // 부모가 리렌더될 때마다 effect가 재실행되어 포커스를 자꾸 되채간다 — ref로 최신 값만
  // 들고 있고 effect 의존성에서는 뺀다.
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })

  // 20260825_039: 시트를 document.body로 포털링하기 위한 마운트 게이트.
  // `document`는 클라이언트에만 존재하므로 SSR·하이드레이션 렌더에서는 false를 돌려주고
  // (아무것도 렌더하지 않음), 하이드레이션이 끝난 뒤에만 true가 되어 포털을 만든다.
  // useEffect+setState 대신 useSyncExternalStore를 쓰는 이유는 effect 안의 동기 setState가
  // 캐스케이딩 렌더를 만든다는 react-hooks 규칙에 걸리기 때문(uiOverlay.ts와 같은 방식).
  const mounted = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  )

  useEffect(() => {
    if (!open) {
      dragBaseRef.current = 0
      velocitySamplesRef.current = []
    }
  }, [open])

  /** 드래그 오프셋은 시트가 열려 있는 동안에만 유효하다. 닫힐 때의 `setDragY(0)`를 위 이펙트에
   *  두면 캐스케이딩 렌더가 되므로(react-hooks/set-state-in-effect) 렌더에서 파생시키고,
   *  state 자체는 닫힘 트랜지션이 끝나는 타이머에서 정리한다(아래 useEffect). */
  const sheetDragY = open ? dragY : 0

  useEffect(() => {
    if (open) {
      const raf = requestAnimationFrame(() => {
        setLingering(true)
        setShown(true)
      })
      return () => cancelAnimationFrame(raf)
    }
    const raf = requestAnimationFrame(() => setShown(false))
    const timer = setTimeout(() => {
      setLingering(false)
      // 드래그 세션 정리 — 이펙트 본문이 아니라 트랜지션 종료 콜백이라 캐스케이딩 렌더가 아니다.
      setDragY(0)
      setDragging(false)
    }, cssDurationMs('--panel-close-dur', 350))
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(timer)
    }
  }, [open])

  // 20260908_0040: 포커스 트랩·복귀·Escape 닫기.
  // `open`이 true가 되는 순간(이미 DOM에 붙어 있음 — `!open && !lingering`에서만 렌더를 건너뛴다)
  // 시트 안으로 포커스를 옮기고, 열려 있는 동안 Tab을 시트 내부로 가둔다. 닫히면 열기 전
  // 포커스 요소로 되돌린다(예: 시트를 연 버튼). 그 요소가 그새 DOM에서 사라졌다면(예: 장착
  // 성공 후 버튼 텍스트가 바뀌며 다른 요소로 교체) `.focus()`는 조용히 아무 일도 하지 않는다.
  useEffect(() => {
    if (!open) return
    const sheetEl = sheetRef.current
    const previouslyFocused = document.activeElement as HTMLElement | null

    const focusFirst = () => {
      const focusable = sheetEl?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
      const first = focusable?.[0]
      if (first) first.focus()
      else sheetEl?.focus()
    }
    focusFirst()

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault()
        onCloseRef.current()
        return
      }
      if (e.key !== 'Tab' || !sheetEl) return

      const focusable = Array.from(sheetEl.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR))
      if (focusable.length === 0) {
        e.preventDefault()
        sheetEl.focus()
        return
      }
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const active = document.activeElement
      if (e.shiftKey) {
        if (active === first || !sheetEl.contains(active)) {
          e.preventDefault()
          last.focus()
        }
      } else {
        if (active === last || !sheetEl.contains(active)) {
          e.preventDefault()
          first.focus()
        }
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      if (previouslyFocused && document.contains(previouslyFocused)) previouslyFocused.focus()
    }
  }, [open])

  // 20260826_005: footer가 있는 동안 "화면 하단부터 footer 상단까지의 높이"를 전역 스토어에
  // 신고해, 이 구간에 뜨는 토스트가 footer 버튼 위로 올라가게 한다. 토스트 사각형은
  // pointer-events-auto라서 겹치면 버튼 탭이 토스트 디스미스로 먹힌다(Toast.tsx 참고).
  //
  // 높이는 계산이 아니라 실제 DOM에서 잰다 — footer는 임의의 ReactNode라 컨텐츠 높이를 여기서
  // 알 수 없다. offsetHeight에는 safe-area까지 포함돼 있으므로, 신고 규약(safe-area 제외)에
  // 맞추려고 resolve된 padding-bottom에서 safe-area 몫을 되돌려 뺀다.
  // `open`이 아니라 `lingering` 기준인 이유: 닫힘 트랜지션 350ms 동안에도 시트는 여전히
  // 화면 하단을 덮고 있다. footer가 없는 시트는 하단에 눌러야 할 것이 없으므로 신고하지 않는다.
  useEffect(() => {
    if (!lingering) return
    const el = footerRef.current
    if (!el) return
    const basePaddingPx = FOOTER_PAD_BOTTOM_PX
    const resolvedPaddingPx = parseFloat(window.getComputedStyle(el).paddingBottom) || 0
    const safeAreaPx = Math.max(0, resolvedPaddingPx - basePaddingPx)
    return pushBottomOverlay(el.offsetHeight - safeAreaPx)
  }, [lingering, hasFooter])

  // 시트가 화면에 떠 있는 동안 배경(main 스크롤 컨테이너)의 스크롤을 잠근다 — 배경이 스크롤되며
  // iOS Safari 동적 툴바가 접혔다 펴지면 dvh 기반 시트 높이가 함께 흔들리는 문제를 막는다.
  // 20260908_0040: 참조 카운팅(`pushMainScrollLock`)으로 바꿨다 — 인스턴스가 자기만의
  // `prevOverflow`를 캡처/복원하던 이전 방식은 "닫히는 시트 → 여는 시트" 전환처럼 두 인스턴스의
  // lingering 구간이 겹칠 때, 먼저 열렸던 시트가 잠기기 전 값(`''`)으로 배경을 되돌려버려
  // 새로 뜬 시트 아래에서 스크롤이 풀리는 창이 생겼다.
  useEffect(() => {
    if (!lingering) return
    return pushMainScrollLock()
  }, [lingering])

  if (!mounted) return null
  if (!open && !lingering) return null

  function handlePointerDown(e: PointerEvent<HTMLDivElement>) {
    draggingRef.current = true
    setDragging(true)
    startYRef.current = e.clientY
    // 스프링백 트랜지션이 아직 진행 중일 수 있으므로, 화면에 실제로 보이는 현재
    // translateY를 읽어 그 지점부터 드래그가 이어지게 한다(고정 duration 트랜지션 중
    // 재드래그 시 점프 방지).
    dragBaseRef.current = sheetRef.current ? Math.max(0, getCurrentTranslateY(sheetRef.current)) : 0
    setDragY(dragBaseRef.current)
    velocitySamplesRef.current = [{ t: e.timeStamp, y: e.clientY }]
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  function handlePointerMove(e: PointerEvent<HTMLDivElement>) {
    if (!draggingRef.current) return
    const delta = e.clientY - startYRef.current
    setDragY(Math.max(0, dragBaseRef.current + delta))

    velocitySamplesRef.current.push({ t: e.timeStamp, y: e.clientY })
    const cutoff = e.timeStamp - VELOCITY_SAMPLE_WINDOW_MS
    velocitySamplesRef.current = velocitySamplesRef.current.filter((s) => s.t >= cutoff)
  }

  function handlePointerUp() {
    if (!draggingRef.current) return
    draggingRef.current = false
    setDragging(false)

    // 릴리즈 속도(px/ms) — 짧고 빠른 하향 플릭이면 거리(dragY)와 무관하게 닫는다.
    const samples = velocitySamplesRef.current
    let velocity = 0
    if (samples.length >= 2) {
      const first = samples[0]
      const last = samples[samples.length - 1]
      const dt = last.t - first.t
      if (dt > 0) velocity = (last.y - first.y) / dt
    }

    if (dragY > DRAG_CLOSE_THRESHOLD || velocity > DRAG_CLOSE_VELOCITY) onClose()
    setDragY(0)
    dragBaseRef.current = 0
    velocitySamplesRef.current = []
  }

  const hasHeader = Boolean(title)

  /*
    20260825_039: 시트를 호출부 자리에 그대로 렌더하면, 조상에 스태킹 컨텍스트를 만드는 요소
    (예: 배지 상세의 `relative z-10` 섹션)가 있을 때 이 루트의 z-50이 그 컨텍스트 '내부' 값으로만
    평가된다. 그러면 루트 컨텍스트에 z-40으로 참여하는 플로팅 탭바나, DOM상 뒤에 오는 형제
    섹션들이 시트 위에 페인트되고(시트가 투명해 보이는 착시), 백드롭 blur도 화면 일부에만 걸린다.
    document.body로 포털링하면 조상 스태킹 컨텍스트를 벗어나 z-50이 루트 기준으로 평가된다.
  */
  return createPortal(
    /* 20260908_0040: 루트 자체는 pointer-events-none — 백드롭·시트 본체가 각자
       data-open(t-panel-backdrop/t-panel-slide)에 따라 auto를 켜지만, 이 루트 div는
       화면 전체를 덮는 fixed inset-0라 그대로 두면 닫힘 트랜지션(--panel-close-dur) 동안,
       특히 prefers-reduced-motion(트랜지션이 즉시 끝나 보이지만 언마운트 타이머는 그대로)
       에서 뒷화면 탭을 350ms 더 먹는다. */
    <div
      className="fixed inset-0 z-50 flex flex-col justify-end pointer-events-none"
      style={{ maxWidth: 430, margin: '0 auto' }}
    >
      {/* Backdrop — 스크림은 --backdrop(검정 50%)이다. 크림(--background) 반투명은 크림 바탕 위에서
          가려지는 느낌이 거의 없었다(티켓 20261015_2133). prefers-reduced-transparency 가드는
          .t-panel-backdrop(transitions.css)에 공용으로 정의(FeedSection·PoiCarouselModal과
          공유)하고, 뒤 화면 흐림(--scrim-blur)도 그 클래스가 맡는다(티켓 20261117_1752). 시트 본체(아래 bg-[var(--card-bg)])는 불투명 유지.
          pointer-events는 같은 파일의 .t-panel-backdrop[data-open]이 담당(20260908_0040). */}
      <div className="absolute inset-0 bg-backdrop t-panel-backdrop" data-open={shown} onClick={onClose} />

      {/*
        Panel reveal 래퍼.
        시트 본체는 드래그-닫기용 inline transform을 쓰기 때문에, 트랜지션용
        transform과 충돌하지 않도록 한 겹 감싼다. --panel-translate-y를 100%로
        두어 시트 자기 높이만큼 아래에서 올라오게 한다.
      */}
      <div
        className="relative flex flex-col min-h-0 t-panel-slide"
        data-open={shown}
        style={{ '--panel-translate-y': '100%' } as CSSProperties}
      >
      {/* Sheet — 20260908_0040: role="dialog"·aria-modal·aria-labelledby(title이 있을 때)로
          보조기술에 다이얼로그로 announce된다. tabIndex=-1은 포커스 가능한 자식이 하나도
          없을 때 시트 자체로 포커스를 옮기기 위한 폴백(포커스 트랩 effect 참조). */}
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={hasHeader ? titleId : undefined}
        tabIndex={-1}
        // 서비스 열 바탕색 패널은 어두운 열과 같은 글자·선 색을 쓴다(globals.css `data-page-dark`, 티켓 20261129_1238). 카드 패널은 이전 그대로다.
        data-page-dark={panelTone === 'background' ? '' : undefined}
        className={[
          'relative rounded-t-2xl flex flex-col',
          panelTone === 'background' ? 'bg-background text-foreground' : 'bg-[var(--card-bg)] text-foreground',
          /* dvh(동적 뷰포트 높이) 사용 — iOS Safari는 vh를 주소창이 숨겨진
             상태의 레이아웃 뷰포트 기준으로 계산해서, 주소창이 보이는 상태로
             열리면 시트 하단과 실제 화면 하단 사이에 틈이 생겨 그 틈으로
             플로팅 탭바(z-40)나 뒷배경이 노출된다(이 시트 자체는 z-50이라
             탭바보다 위에 있어야 정상). dvh는 실제 보이는 뷰포트 기준이라
             이 틈이 생기지 않는다. */
          topGapPx === undefined ? (detent === 'full' ? 'h-[var(--sheet-full-height)]' : 'max-h-[var(--sheet-max-height)]') : '',
        ].join(' ')}
        style={{
          transform: `translateY(${sheetDragY}px)`,
          transition: dragging ? 'none' : 'transform 200ms ease-out',
          ...(topGapPx !== undefined ? { height: `calc(100dvh - ${topGapPx}px)` } : {}),
        }}
      >
        {/* Handle */}
        <div
          className="flex justify-center pt-3 pb-1 shrink-0 touch-none cursor-grab"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          {/* 20260816_012: 보더로 그린 속 빈 핸들 → 실제 채워진 바로 교체. 색은 --border(크림 위 흰색 반투명은 안 보인다) */}
          <div className="w-10 h-1 rounded-full bg-border" />
        </div>

        {hasHeader && (
          <div className={headerClassName ?? 'px-6 pt-5 shrink-0'}>
            <h2
              id={titleId}
              className={titleClassName ?? TITLE_CLASS_DEFAULT}
            >
              {title}
            </h2>
          </div>
        )}

        <div className={contentScrollable ? 'overflow-y-auto flex-1' : 'overflow-hidden overscroll-none flex-1'}>
          {children}
        </div>

        {hasFooter ? (
          /* 스크롤 영역과 분리된 형제 요소 — flex-1인 위 스크롤 영역이 알아서
             줄어들기 때문에 콘텐츠 길이와 무관하게 항상 화면에 보인다.
             여백(캔버스 기준, 티켓 20261110_2150): 좌우 20 · 위 8 · 아래 safe-area+20. */
          <div
            ref={footerRef}
            // 20260816_012: 상단 1px 구분선(hr 대체) 제거 → 스크롤 영역과 다른 배경톤으로 구분
            className={`shrink-0 px-5 pt-2 ${panelTone === 'background' ? 'bg-background' : 'bg-surface'}`}
            style={{
              paddingBottom: `calc(env(safe-area-inset-bottom) + ${FOOTER_PAD_BOTTOM_PX}px)`,
            }}
          >
            {footer}
          </div>
        ) : (
          <div className="shrink-0 pb-[var(--spacing-safe-bottom)]" />
        )}
      </div>
      </div>
    </div>,
    document.body
  )
}
