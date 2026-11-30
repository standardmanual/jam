/**
 * /intro 설정값 한 곳 (티켓 20261130_1518). 장면·플레이어 코드는 숫자를 여기서만 읽는다.
 */

/** 흐림 효과 켜짐. 끄면 크기·투명도 변화만으로 같은 장면을 그린다(상위 티켓 20261130_1514 결정: 실기기 시험 뒤 유지 여부를 정한다) */
export const INTRO_BLUR_ENABLED = true

/** 무대 기준 크기(16:9). 장면은 이 좌표로 그리고 화면 크기에 맞춰 통째로 줄이거나 늘린다 */
export const STAGE_WIDTH = 640
export const STAGE_HEIGHT = 360

/** 판(서비스 화면)의 기준 높이. 폭은 서비스 열 폭 토큰(--app-max-width, 430px)이 정한다 */
export const PANEL_HEIGHT = 860

export type CameraDistance = 'far' | 'mid' | 'near'

/** 카메라 3단계. 판 레이어에 translate(x, y) scale(scale)을 건다(원점은 왼쪽 위). 단위는 무대 좌표 px */
export const CAMERA: Record<CameraDistance, { x: number; y: number; scale: number }> = {
  far: { x: 230, y: 0, scale: 0.42 },
  mid: { x: 24, y: 10, scale: 0.82 },
  near: { x: -150, y: -10, scale: 1.5 },
}

/** 마디 전환: 지금 마디가 빠지는 시간 / 그 뒤까지 새 입력을 받지 않는 시간 */
export const EXIT_MS = 300
export const LOCK_MS = 500

/** 쓸기 판정 */
export const SWIPE_MIN_PX = 40
export const FLICK_MIN_PX = 16
export const FLICK_VELOCITY_PX_PER_MS = 0.6
/** 이만큼 안 움직이고 짧게 뗐으면 탭이다 */
export const TAP_MAX_MOVE_PX = 10
export const TAP_MAX_MS = 400
/** 휠 한 번이 마디 이동으로 읽히는 최소 세기 */
export const WHEEL_MIN_DELTA = 4

/** 조작 장치·위치 표시를 보이는 시간 */
export const CONTROLS_VISIBLE_MS = 3000
export const POSITION_VISIBLE_MS = 1000

/** 세로 진입 안내에서 세로 고정 안내 문구를 더하는 시간 */
export const PORTRAIT_HINT_MS = 4000

/** 장면 경과 시간을 화면에 알리는 간격 */
export const CLOCK_TICK_MS = 50

/** 등장·퇴장 시간 */
export const ENTER_MS = 500
export const LEAVE_MS = 200

/** 전환 곡선. 등장은 감속, 퇴장은 가속이라 등장보다 빠르게 빠진다. 디자인시스템의 감속 곡선과 같은 값이지만 기본값 층을 직접 참조할 수 없어 숫자로 둔다 */
export const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)'
export const EASE_IN = 'cubic-bezier(0.4, 0, 1, 1)'

/**
 * 메뉴 마디 ⑥~⑫ 무대 값 (티켓 20261130_1843). 판 높이는 «판이 무대 아래 끝까지 오는 높이»를 카메라 값에서 계산한다.
 */
/** 판 폭. 서비스 열 폭 토큰(--app-max-width)과 같은 값이다 */
export const MENU_PANEL_WIDTH = 430
/** 원경 ⑥에서 판과 판 사이 간격(판 좌표) */
export const MENU_PANEL_GAP = 60
/** 원경 ⑥ 판 위쪽 이름표 띠 높이(무대 px). 판은 이만큼 내려 놓는다 */
export const MENU_FAR_TOP = 44
/** 원경 ⑥ 패닝이 시작·끝날 때 첫 판의 왼쪽 끝·마지막 판의 오른쪽 끝이 무대 가장자리에서 떨어진 거리(무대 px) */
export const MENU_FAR_MARGIN = 20
export const MENU_PANEL_COUNT = 5
/** 원경 ⑥ 판 높이 / 중경 ⑦~⑪ 판 높이(둘 다 무대 아래 끝에 맞춘다) */
export const MENU_FAR_PANEL_HEIGHT = Math.floor((STAGE_HEIGHT - MENU_FAR_TOP) / CAMERA.far.scale)
export const MENU_MID_PANEL_HEIGHT = Math.floor((STAGE_HEIGHT - CAMERA.mid.y) / CAMERA.mid.scale)
/** 패닝 이동량(판 좌표). 시작은 첫 판이 왼쪽 여백에, 끝은 마지막 판이 오른쪽 여백에 닿는다 */
export const MENU_PAN_FROM_X = (MENU_FAR_MARGIN - CAMERA.far.x) / CAMERA.far.scale
export const MENU_PAN_TO_X =
  (STAGE_WIDTH - MENU_FAR_MARGIN - CAMERA.far.x) / CAMERA.far.scale -
  ((MENU_PANEL_COUNT - 1) * (MENU_PANEL_WIDTH + MENU_PANEL_GAP) + MENU_PANEL_WIDTH)
/** 판 윗줄(TopNavBar) 높이. --topnav-height 토큰과 같은 값이다 */
export const MENU_TOPNAV_HEIGHT = 56
/** ⑦~⑪ 큰 글자 자리(판 오른쪽 열, 무대 px). 판 오른쪽 끝(약 377)에서 판 폭의 1/10쯤 띄운다 */
export const MENU_TEXT_BOX = { left: 412, width: 220 }
/** ⑫ 프로필 판: 근경에서 무대 밖으로 나가지 않는 높이, 근경에서 무대 가운데가 놓이는 판 좌표 x */
export const MENU_PROFILE_PANEL_HEIGHT = 200
export const MENU_NEAR_CENTER_X = (STAGE_WIDTH / 2 - CAMERA.near.x) / CAMERA.near.scale

/**
 * 시나리오 D 마디 ⑬~⑯ 무대 값 (티켓 20261130_1926). 판 좌표(판 폭 430)와 무대 px를 섞어 쓰는 값은 단위를 적어 둔다.
 */
/** 큰 글자 왼쪽 자리(무대 px). 무대 가운데보다 왼쪽에 둔다 */
export const SCENARIO_BIG_LEFT = 48
/** ⑬ 투데이 판: 챕터 게이지 줄 높이(판 px, 게이지 카드 128 + 위아래 여백 32). 피드 카드가 이 높이만큼 아래에서 시작한다 */
export const SCENARIO_GAUGE_ROW_HEIGHT = 160
/** ⑬ 홈 피드 카드 폭(판 px). 카드는 정사각형이고 글자 크기는 카드 폭에 비례한다 */
export const SCENARIO_FEED_CARD_WIDTH = 280
/** 중경 카메라 안에서 판을 더 당기는 배율(⑬ 피드 카드·⑮ 장소 카드). 카메라 배율과 곱해진다 */
export const SCENARIO_ZOOM = 1.15
/** ⑮ 소식 판: 판 배율(무대 px / 판 px)·판 높이(판 px)·행 높이(판 px). 판 오른쪽에 게이지 카드가 들어갈 폭을 남긴다 */
export const SCENARIO_NEWS_SCALE = 1
export const SCENARIO_NEWS_PANEL_HEIGHT = 356
export const SCENARIO_NEWS_ROW_HEIGHT = 72
export const SCENARIO_NEWS_LEFT = 16
/** ⑮ 소식 판 오른쪽 게이지 카드 자리(무대 px) */
export const SCENARIO_GAUGE_BOX = { left: 478, width: 330 }
/** ⑬ 미션 상세 판: 중경 카메라 안에서 판을 당기는 배율. 판 안 14px 글자가 화면 기준 12px 이상이 되도록 정했다(0.82 × 1.1 × 14 ≈ 12.6px). 판 높이는 당긴 만큼 줄여 무대 안에 들인다 */
export const SCENARIO_MISSION_ZOOM = 1.1
export const SCENARIO_MISSION_PANEL_HEIGHT = Math.floor(MENU_MID_PANEL_HEIGHT / SCENARIO_MISSION_ZOOM)
/** 누름 기법: 대상이 눌리는 배율과 시간(ms) */
export const SCENARIO_PRESS_SCALE = 0.96
export const SCENARIO_PRESS_MS = 120

/**
 * 시나리오 B 마디 ⑰~⑳ 무대 값 (티켓 20261130_2217).
 */
/** ⑰ 지도 판 폭(판 px). 핀 9곳이 흩어지고 원경에서 가로로 패닝하려면 서비스 열 폭보다 넓어야 한다 */
export const SCENARIO_B_MAP_WIDTH = 2000
/** ⑰ 패닝 시간(ms)과 곡선(ease-in-out 계열). 이동량은 ⑥과 같은 방식으로 첫 끝·마지막 끝이 무대 여백에 닿게 정한다 */
export const SCENARIO_B_PAN_MS = 4800
export const SCENARIO_B_PAN_EASE = 'cubic-bezier(0.4, 0, 0.2, 1)'
export const SCENARIO_B_PAN_FROM_X = (MENU_FAR_MARGIN - CAMERA.far.x) / CAMERA.far.scale
export const SCENARIO_B_PAN_TO_X = (STAGE_WIDTH - MENU_FAR_MARGIN - CAMERA.far.x) / CAMERA.far.scale - SCENARIO_B_MAP_WIDTH
/** ⑰ 원경 핀 이름표 글자 크기(무대 px, Tailwind text-sm = 14) / 핀 반지름(판 px)·핀과 이름표 사이(무대 px) */
export const SCENARIO_B_LABEL_FONT = 14
export const SCENARIO_B_LABEL_LINE = 19
export const SCENARIO_B_PIN_RADIUS = 20
export const SCENARIO_B_LABEL_GAP = 3
/** ⑱⑲ 장소 카드 장면: 중경 카메라 안에서 판을 당기는 배율. 판 안 12px 글자가 화면 기준 12px 이상이 되게 정했다(0.82 × 1.25 × 12 = 12.3px) */
export const SCENARIO_B_CARD_ZOOM = 1.25
/** ⑱⑲ 장소 카드 장면에서 카드 가운데가 놓이는 무대 좌표 / 큰 글자 자리(무대 px). 판 오른쪽 끝(약 411)에서 띄운다 */
export const SCENARIO_B_CARD_TARGET = { x: 190, y: STAGE_HEIGHT / 2 }
export const SCENARIO_B_TEXT_BOX = { left: 420, width: 212 }
/** ⑱⑲ 컬렉션 상세 판: 판 폭(판 px)·무대 위치(무대 px)·배율(0.82 × 1.1 ≈ 0.902)·판 높이(판 px, 무대 아래 끝까지) */
export const SCENARIO_B_DETAIL_WIDTH = 300
export const SCENARIO_B_DETAIL_LEFT = 16
export const SCENARIO_B_DETAIL_TOP = 10
export const SCENARIO_B_DETAIL_SCALE = CAMERA.mid.scale * SCENARIO_MISSION_ZOOM
export const SCENARIO_B_DETAIL_HEIGHT = Math.floor((STAGE_HEIGHT - SCENARIO_B_DETAIL_TOP) / SCENARIO_B_DETAIL_SCALE)
/** 상세 판 안 진행 숫자(ProgressCountBar) 확대 배율. 숫자가 12px라 판 배율 0.902에서는 작아져 이만큼 키운다(12 × 1.25 × 0.902 = 13.5px) */
export const SCENARIO_B_COUNT_SCALE = 1.25
/** ⑲ 완성 카드 자리(무대 px). 카드 글자(12px 칩)가 배율 1에서 읽히도록 판 배율 없이 놓는다 */
export const SCENARIO_B_COMPLETE_BOX = { left: 300, width: 170 }

/**
 * 메뉴 마디 ⑥~⑫ 캡처 판 값 (티켓 20261201_0030 C-2). 숫자만 둔다 — 색·글자 값은 캡처 이미지가 가진다.
 */
/** 캡처 뷰포트 폭(CSS px). 캡처 이미지 한 장의 폭이고 `jam-web/scripts/intro-capture/targets.json`의 viewport와 같은 값이다 */
export const CAPTURE_VIEWPORT_WIDTH = 390
/** 캡처 파일이 없을 때 «빈 판 틀»이 따르는 이미지 크기(CSS px). 뷰포트와 같다 */
export const CAPTURE_BLANK_SIZE = { width: 390, height: 844 }
/** 캡처 파일·좌표가 없을 때 점·확대 중심이 놓이는 이미지 비율(판 가운데) */
export const CAPTURE_DEFAULT_TARGET = { x: 0.5, y: 0.5 }
/** 중경 ⑦~⑪에서 캡처 이미지를 판 안에서 더 당기는 배율. 실제 화면의 가장 작은 글자(12px: 배지 칩·탭바 라벨·인벤토리 n/n)가 가로 휴대폰에서 화면 기준 12px 이상이 되게 정했다(12 × 430/390 × 0.82 × 1.25 ≈ 13.6px) */
export const MENU_CAPTURE_ZOOM = 1.25
/** 실제 화면 안 가장 작은 글자 크기(CSS px). 시험이 12px 이상 기준을 계산할 때 쓴다 */
export const CAPTURE_MIN_TEXT_PX = 12
/** 확대 중심(대상 요소)이 판 창 안에서 놓일 위치 비율 */
export const MENU_CAPTURE_ANCHOR = { x: 0.5, y: 0.4 }
/** ⑦·⑩ 긴 캡처가 위로 넘어가는 시간(ms) */
export const MENU_CAPTURE_SCROLL_MS = 1400
/** ⑫ 근경 프로필 판에서 «트라이브 · 챕터 N» 줄이 놓일 창 안 위치 비율 */
export const MENU_PROFILE_CAPTURE_ANCHOR = { x: 0.5, y: 0.45 }
