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
