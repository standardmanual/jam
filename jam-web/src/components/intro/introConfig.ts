/**
 * /intro 설정값 한 곳 (티켓 20261130_1518). 장면·플레이어 코드는 숫자를 여기서만 읽는다.
 */

/** 흐림 효과 켜짐. 끄면 크기·투명도 변화만으로 같은 장면을 그린다(상위 티켓 20261130_1514 결정: 실기기 시험 뒤 유지 여부를 정한다) */
export const INTRO_BLUR_ENABLED = true

/** 무대 기준 크기(16:9). 장면은 이 좌표로 그리고 화면 크기에 맞춰 통째로 줄이거나 늘린다 */
export const STAGE_WIDTH = 640
export const STAGE_HEIGHT = 360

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

/** 캡처 뷰포트 폭(CSS px). 캡처 이미지 한 장의 폭이고 `jam-web/scripts/intro-capture/targets.json`의 viewport와 같은 값이다 */
export const CAPTURE_VIEWPORT_WIDTH = 390
/** 캡처 파일이 없을 때 «빈 폰 화면»이 따르는 이미지 크기(CSS px). 뷰포트와 같다 */
export const CAPTURE_BLANK_SIZE = { width: 390, height: 844 }
/** 캡처 파일·좌표가 없을 때 점이 놓이는 이미지 비율(화면 가운데) */
export const CAPTURE_DEFAULT_TARGET = { x: 0.5, y: 0.5 }

/**
 * 폰 목업 값 (티켓 20261201_1850 C-7). 서비스 화면은 캡처 이미지 한 장을 폰 화면 폭 100%로 통째로 놓는다 — 확대해서 자르지 않는다.
 * 크기·간격은 무대 px다. 폰 높이 328은 무대 위·아래 여백 16씩이고, 화면 폭은 화면 높이에 캡처 비율(390:844)을 곱한 값이다.
 */
export const PHONE_HEIGHT = 328
/** 베젤 두께. 베젤 한 줄 둘레 선(1px)을 포함한다 */
export const PHONE_BEZEL = 6
export const PHONE_SCREEN_HEIGHT = PHONE_HEIGHT - PHONE_BEZEL * 2
export const PHONE_SCREEN_WIDTH = (PHONE_SCREEN_HEIGHT * CAPTURE_BLANK_SIZE.width) / CAPTURE_BLANK_SIZE.height
export const PHONE_WIDTH = PHONE_SCREEN_WIDTH + PHONE_BEZEL * 2
/** 화면 배율 = 폰 화면 폭 / 캡처 폭. 점·커서 좌표는 이 값으로 줄어든 이미지 위에서 계산한다 */
export const PHONE_SCALE = PHONE_SCREEN_WIDTH / CAPTURE_VIEWPORT_WIDTH
/** 폰 위쪽 자리(무대 위·아래 여백 16) */
export const PHONE_TOP = (STAGE_HEIGHT - PHONE_HEIGHT) / 2
/** 폰이 무대 왼쪽·오른쪽 끝에서 떨어진 거리 */
export const PHONE_SIDE_X = 56
/** 폰 두 대 사이 간격 */
export const PHONE_GAP = 16
/** 폰과 반대편 큰 글자 사이 간격, 큰 글자 영역 폭 */
export const PHONE_TEXT_GAP = 56
export const PHONE_TEXT_WIDTH = 260
/** 펀치홀 지름과 화면 위에서 떨어진 거리 */
export const PHONE_PUNCH_SIZE = 6
export const PHONE_PUNCH_TOP = 6
/** 폰 전체가 옆으로 넘어가는 패닝(㉒㉖ 카드→카드)의 두 번째 폰 거리. 무대 폭이라 패닝 전에는 무대 밖(오른쪽)에 있다 */
export const PHONE_PAN_STEP = STAGE_WIDTH

/**
 * 메뉴 마디 ⑥~⑫ 값 (티켓 20261130_1843, 폰 목업 20261201_1850). 폰 자리는 같은 마디 안에서 고정한다.
 */
/** ⑥ 원경 5대: 폰 전체를 줄이는 배율, 폰 사이 간격(줄이기 전 폰 px), 폰 위쪽 자리와 패닝 시작·끝 여백(무대 px). 폰은 무대 위·아래로 나가지 않는다 */
export const MENU_FAR_SCALE = 0.75
export const MENU_FAR_GAP = 40
export const MENU_FAR_TOP = 56
export const MENU_FAR_MARGIN = 20
export const MENU_PANEL_COUNT = 5
/** ⑥ 줄인 폰 한 줄의 폭(무대 px)과 패닝이 시작·끝날 때 줄의 왼쪽 위치(무대 px). 시작은 첫 폰이 왼쪽 여백에, 끝은 마지막 폰이 오른쪽 여백에 닿는다 */
export const MENU_FAR_ROW_WIDTH = (MENU_PANEL_COUNT * PHONE_WIDTH + (MENU_PANEL_COUNT - 1) * MENU_FAR_GAP) * MENU_FAR_SCALE
export const MENU_PAN_FROM_X = MENU_FAR_MARGIN
export const MENU_PAN_TO_X = STAGE_WIDTH - MENU_FAR_MARGIN - MENU_FAR_ROW_WIDTH
/** ⑦·⑩ 긴 캡처가 폰 화면 안에서 위로 넘어가는 시간(ms) */
export const MENU_CAPTURE_SCROLL_MS = 1400

/**
 * 시나리오 마디 값. 큰 글자 왼쪽 자리(무대 px)는 폰이 없는 마디(⑯⑳㉔㉘)와 폰보다 먼저 나오는 글자(⑬⑭㉕)의 자리다.
 */
export const SCENARIO_BIG_LEFT = 48
/** ⑰ 지도 캡처가 폰 화면 안에서 넘어가는 시간(ms) */
export const SCENARIO_B_PAN_MS = 4800
/** ㉒ 장소 카드 패닝 시간(ms) */
export const SCENARIO_C_PAN_MS = 1200
/** ㉕ 큰 글자 «혼자 이기는 달리기 말고,» → «함께 잇는 달리기»가 바뀌는 간격(ms) */
export const SCENARIO_A_OPEN_SWAP_MS = 1800
/** ㉘ 큰 글자 네 단계가 바뀌는 간격(ms). 마지막 문구가 약 3초 머문다 */
export const SCENARIO_A_CLOSE_SWAP_MS = 1600
/** ㉖ 장소 카드 패닝 시간(ms) */
export const SCENARIO_A_PAN_MS = 1200
/** ㉖㉗ 이름표 커서가 카드 위 아이템 자리로 옮겨 가는 시간(ms) */
export const SCENARIO_A_CURSOR_MS = 800

/**
 * 마무리 마디 ㉙ 무대 값 (티켓 20261201_1257). 숫자만 둔다.
 */
/** 큰 글자 첫 줄 타자가 시작하는 시각(ms) */
export const ENDING_TYPE_AT = 300
/** 첫 줄이 같은 자리에서 둘째 줄로 바뀌는 시각(ms)과 바뀌는 시간(ms) */
export const ENDING_SWAP_AT = 2000
export const ENDING_SWAP_FADE_MS = 400
/** 큰 글자 한 덩이의 가운데가 놓이는 무대 높이 위치(무대 높이의 1/3) */
export const ENDING_TEXT_CENTER_Y = STAGE_HEIGHT / 3
/** 탭바가 나타나는 시각(ms), 켜진 칸이 첫 칸에서 시작하는 시각(ms)과 칸당 간격(ms) */
export const ENDING_TABBAR_AT = 3000
export const ENDING_TAB_STEP_AT = 3200
export const ENDING_TAB_STEP_MS = 450
/** 탭바 아래 끝이 무대 아래에서 떨어진 거리(무대 px) */
export const ENDING_TABBAR_BOTTOM = 20
/** 탭바 최대 폭(--floating-bar-max-width)과 같다 */
export const ENDING_TABBAR_WIDTH = 388
/** 탭바 가운데에서 투데이 칸 가운데까지의 거리(무대 px). 확대 중심을 투데이 칸에 둔다 */
export const ENDING_TODAY_OFFSET = 151
/** 두 단추가 나타나는 시각(ms), 위·아래 단추 사이 시차(ms), 아래에서 올라오는 거리(무대 px) */
export const ENDING_BUTTONS_AT = 3800
export const ENDING_BUTTON_STAGGER_MS = 60
export const ENDING_BUTTON_RISE_PX = 10
/** 두 단추의 폭·간격(무대 px). 높이는 Button이 정한다(44px 이상) */
export const ENDING_BUTTON_WIDTH = 200
export const ENDING_BUTTON_GAP = 12
/** 단추 묶음의 윗자리(무대 px). 글자와 탭바 사이에 놓인다 */
export const ENDING_BUTTONS_TOP = 164
/** 글자·단추가 빠지고 투데이 칸이 커지기 시작하는 시각(ms), 커지는 시간(ms)과 배율 */
export const ENDING_ZOOM_AT = 6000
export const ENDING_ZOOM_MS = 1800
export const ENDING_ZOOM_SCALE = 9
