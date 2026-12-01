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
/** ⑮⑲ 판 오른쪽 챕터 게이지 캡처 자리(무대 px) */
export const SCENARIO_GAUGE_BOX = { left: 478, width: 330 }

/**
 * 시나리오 B 마디 ⑰~⑳ 무대 값 (티켓 20261130_2217).
 */
/** ⑰ 원경 지도 캡처가 판 창 안에서 넘어가는 시간(ms) */
export const SCENARIO_B_PAN_MS = 4800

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

/**
 * 시나리오 D·B 캡처 판 값 (티켓 20261201_0201 C-3). 숫자만 둔다.
 * 챕터 게이지 캡처 창(판 밖 오른쪽, 카메라 없음): 게이지 카드가 창에 가득 차도록 이미지를 당기는 배율과 창 높이(무대 px).
 * 실제 화면 12px 글자가 화면 기준 12px 이상이 되는지는 시험이 계산한다.
 */
export const SCENARIO_GAUGE_ZOOM = 1.2
export const SCENARIO_GAUGE_WINDOW_HEIGHT = 160

/**
 * 시나리오 C 마디 ㉑~㉔ 무대 값 (티켓 20261201_1042). 숫자만 둔다 — 색·글자 값은 캡처 이미지가 가진다.
 */
/** ㉑·㉓ 믹스 화면 캡처를 판 안에서 당기는 배율. 재료 칸 이름(실제 화면 12px)이 가로 휴대폰에서 화면 기준 12px 이상이면서, 칸 5개 이름이 좌우로 잘리지 않는 값이다(시험이 12px 이상을 계산한다) */
export const SCENARIO_C_MIX_ZOOM = 1.05
/** ㉒ 동기화 알약을 누르는 구간의 배율. 알약(실제 화면 높이 약 32px)이 화면 기준 44px 이상 터치 크기로 보이게 정했다(시험이 계산한다) */
export const SCENARIO_C_PILL_ZOOM = 1.5
/** ㉒ 알약이 판 창 안에서 놓일 위치 비율(오른쪽 위) */
export const SCENARIO_C_PILL_ANCHOR = { x: 0.8, y: 0.25 }
/** ㉒ 장소 카드 두 장이 놓이는 간격(판 좌표). 둘째 판이 패닝 전에 중경 무대 밖(오른쪽)에 있도록 정했다 */
export const SCENARIO_C_PAN_STEP = 760
/** ㉒ 장소 카드 패닝 시간(ms) */
export const SCENARIO_C_PAN_MS = 1200
/** ㉑ 원경에서 판 아래 큰 글자가 놓이는 위쪽 위치(무대 px) */
export const SCENARIO_C_FAR_TEXT_TOP = 200
/** ㉓ 믹스 단추로 확대 중심이 내려가는 시간(ms) */
export const SCENARIO_C_MIX_PAN_MS = 1200

/**
 * 시나리오 A 마디 ㉕~㉘ 무대 값 (티켓 20261201_1256). 숫자만 둔다 — 색·글자 값은 캡처 이미지가 가진다.
 */
/** ㉕ 큰 글자 «혼자 이기는 달리기 말고,» → «함께 잇는 달리기»가 바뀌는 간격(ms) */
export const SCENARIO_A_OPEN_SWAP_MS = 1800
/** ㉘ 큰 글자 네 단계가 바뀌는 간격(ms). 마지막 문구가 약 3초 머문다 */
export const SCENARIO_A_CLOSE_SWAP_MS = 1600
/** ㉖ 장소 카드 두 장이 놓이는 간격(판 좌표)과 옆으로 넘어가는 시간(ms). 둘째 판이 패닝 전에 중경 무대 밖(오른쪽)에 있도록 정했다 */
export const SCENARIO_A_PAN_STEP = 760
export const SCENARIO_A_PAN_MS = 1200
/** ㉖㉗ 이름표 커서가 카드 위 아이템 자리로 옮겨 가는 시간(ms) */
export const SCENARIO_A_CURSOR_MS = 800
/** ㉖ 픽업 시트에서 일련번호가 놓이는 판 창 안 위치 비율. 아래 단추가 같은 창 안에 들어오도록 위쪽에 둔다 */
export const SCENARIO_A_SERIAL_ANCHOR = { x: 0.5, y: 0.25 }
/** ㉖ 시트의 픽업·드랍 대상(아래쪽)이 놓이는 판 창 안 위치 비율 */
export const SCENARIO_A_SHEET_ANCHOR = { x: 0.5, y: 0.7 }
/** ㉗ 소식 화면을 당기는 배율과 맨 위 줄이 놓이는 위치 비율. 줄 글자(실제 화면 12px)가 가로 휴대폰에서 화면 기준 12px 이상이고 줄이 왼쪽부터 보이는 값이다(시험이 12px 이상을 계산한다) */
export const SCENARIO_A_NEWS_ZOOM = 1.1
export const SCENARIO_A_NEWS_ANCHOR = { x: 0.75, y: 0.3 }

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

/**
 * 오픈 마디 ② 캡처 판 값 (티켓 20261201_1443). 숫자만 둔다 — 색·글자 값은 캡처 이미지가 가진다.
 */
/** 투데이 캡처를 판 안에서 당기는 배율. 실제 화면 가장 작은 글자(12px)가 가로 휴대폰에서 화면 기준 12px 이상이면서 알약·인사·게이지·홈 피드 카드가 되도록 많이 보이는 값이다(시험이 12px 이상을 계산한다) */
export const OPEN_TODAY_ZOOM = 1.15
/** 투데이에서 동기화 알약(확대 중심)이 판 창 안에서 놓일 위치 비율. 위쪽에 두어 아래 카드가 같이 보이게 한다 */
export const OPEN_TODAY_ANCHOR = { x: 0.5, y: 0.2 }

/**
 * 철학 마디 ③④⑤ 캡처 판 값 (티켓 20261201_1446 C-5b). 숫자만 둔다 — 색·글자 값은 캡처 이미지가 가진다.
 * 캡처가 아직 없어 추정한 값이라, 캡처를 내보낸 뒤 눈으로 보고 맞춘다. 12px 이상 기준과 높이가 들어가는지는 시험이 계산한다.
 */
/** ③ 판 밖 가운데 창 크기(무대 px)와 투데이 캡처 배율(창 폭 대비 이미지 폭). 챕터 게이지 아랫부분과 «진행»·«팔로잉» 두 칸이 한 창에 들어오고, 물러난 판(scale 0.92)에서도 실제 12px 글자가 화면 기준 12px 이상이 되는 값이다 */
export const PHILOSOPHY_TODAY_WINDOW = { width: 372, height: 184 }
export const PHILOSOPHY_TODAY_ZOOM = 1.07
/** ③ «진행» 칸(확대 중심)이 창 안에서 놓일 위치 비율. 두 칸이 창 가운데에 오고 위쪽에 게이지 아랫부분이 보인다 */
export const PHILOSOPHY_TODAY_ANCHOR = { x: 0.25, y: 0.7 }
/** ④ 친구 활동 피드 캡처를 중경 판 창 안에서 당기는 배율. 행의 가장 작은 글자(12px)가 화면 기준 12px 이상이 되는 가장 작은 값에 가깝다(높이가 가장 많이 보인다) */
export const PHILOSOPHY_FEED_ZOOM = 1.03
/** ④ 행 목록 상자(확대 중심)가 판 창 안에서 놓일 위치 비율. 행 4개(약 405px)가 창(약 375px)보다 길어 가운데에 두면 첫 행 윗줄이 잘려 보인다. 첫 행이 온전히 보이게 조금 내리고 넷째 행이 아래에서 잘리게 둔다(목록이 이어진다는 모양) */
export const PHILOSOPHY_FEED_ANCHOR = { x: 0.5, y: 0.55 }
/** ④ 행 목록이 판 창보다 길어 아래에서 잘려도 되는 높이(판 px). 넷째 행(아이템 픽업)의 맨 아랫줄(등급 칩)까지만 잘린다. 12px 규칙 때문에 배율을 더 줄일 수 없고, 행 4개를 3개로 줄이는 것은 스펙 변경이라 이 만큼의 잘림을 허용한다(캡처 후 실측 458.8판 px 대 창 426판 px, 첫 행은 온전히 보인다) */
export const PHILOSOPHY_FEED_MAX_CLIP_PX = 40
/** ⑤ 트라이브 선택 캡처 배율(판 폭 대비 이미지 폭)과 그 판 폭(판 px). 카드 5장이 세로로 쌓여 판 창 높이에 들어가야 해 판 폭보다 조금 좁게 둔다. 한 줄 소개(실제 14px)가 화면 기준 12px 이상이다 */
export const PHILOSOPHY_TRIBE_ZOOM = 0.9
export const PHILOSOPHY_TRIBE_WIDTH = Math.round(MENU_PANEL_WIDTH * PHILOSOPHY_TRIBE_ZOOM)
/** ⑤ 카드 목록 상자(확대 중심)가 판 창 안에서 놓일 위치 비율: 가운데 */
export const PHILOSOPHY_TRIBE_ANCHOR = { x: 0.5, y: 0.5 }
