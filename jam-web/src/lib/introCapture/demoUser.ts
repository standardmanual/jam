/**
 * /intro 캡처용 데모 유저 (티켓 20261130_2329 C-1). 전부 가공 값이다 — 실제 유저의 이름·사진·기록이 아니다.
 */
import type { MyChapterResult } from '@/lib/chapter/read'
import type { TodayLeftStatus, TodayRightStatus } from '@/lib/today/status'
import type { TopNavData } from '@/lib/topNavData'
import { d } from '@/lib/i18n'

export const DEMO_DISPLAY_NAME = '잼러너'

export const DEMO_TOP_NAV: TopNavData = {
  username: 'demo_runner',
  avatarUrl: null,
  stravaState: 'connected',
  hasUnreadNotifications: false,
}

/** Strava를 아직 동기화하지 않은 사람의 상단 바(티켓 20261201_1446): 동기화 알약이 미연동 모양(`stravaState: 'none'`)으로 그려진다 */
export const DEMO_TOP_NAV_NO_STRAVA: TopNavData = { ...DEMO_TOP_NAV, stravaState: 'none' }

/** 데모 유저의 챕터. 투데이 기본 화면과 챕터 게이지 장면의 시작이 같은 값이고, 게이지가 차오른 뒤는 다음 챕터다 */
export const DEMO_CHAPTER_NO = 3
export const DEMO_CHAPTER_JAM = 420
export const DEMO_CHAPTER_REQUIRED_JAM = 1000

export function buildDemoChapter(tribeName: string | null): MyChapterResult {
  return {
    ok: true,
    chapterNo: DEMO_CHAPTER_NO,
    chapterJam: DEMO_CHAPTER_JAM,
    requiredJam: DEMO_CHAPTER_REQUIRED_JAM,
    nextChapterNo: DEMO_CHAPTER_NO + 1,
    isLastChapter: false,
    progress: DEMO_CHAPTER_JAM / DEMO_CHAPTER_REQUIRED_JAM,
    tribeName,
  }
}

export const DEMO_LEFT_STATUS: TodayLeftStatus = {
  kind: 'progress',
  name: '푸드트럭 네 번 만나기',
  current: 0,
  total: 4,
  missionType: 'activity_count',
  href: '/missions',
}

export const DEMO_RIGHT_STATUS: TodayRightStatus = {
  kind: 'friend_activity',
  count: 3,
  href: '/following',
  singleFriendName: null,
}

/**
 * 오픈 마디 ②(티켓 20261201_1443)의 상태 띠: 시나리오 D의 푸드트럭 미션이 아니라 신규 유저가 보는 실제 안내 문구(`d.todayStatus.suggestionMissions`)와 «팔로잉» 시작 안내다.
 */
export const OPEN_LEFT_STATUS: TodayLeftStatus = { kind: 'suggestion', text: d.todayStatus.suggestionMissions, category: 'missions', href: '/missions' }
export const OPEN_RIGHT_STATUS: TodayRightStatus = { kind: 'no_following', href: '/search' }

/**
 * 철학 마디 ③(티켓 20261201_1446)의 «진행» 칸: Strava를 아직 동기화하지 않은 사람이 실제로 보는 칸(`d.todayStatus.stravaCta`)이다.
 * 이동 주소는 화면에 보이지 않는다. 실제는 `/api/strava/auth`지만 캡처 스크립트가 `/api` 요청을 실패로 보므로 안전한 화면 경로로 둔다.
 */
export const STRAVA_LEFT_STATUS: TodayLeftStatus = { kind: 'strava_not_connected', href: '/missions' }

/** 데모 프로필(티켓 20261201_0030 C-2). 다른 유저 프로필 화면에서 «트라이브 · 챕터 N» 줄을 보이는 가공 값이다 */
export const DEMO_PROFILE = { username: 'demo_runner', display_name: DEMO_DISPLAY_NAME, avatar_url: null }
export const DEMO_PROFILE_CHAPTER_NO = DEMO_CHAPTER_NO
export const DEMO_PROFILE_BADGE_COUNT = 9
export const DEMO_FOLLOWER_COUNT = 12
export const DEMO_FOLLOWING_COUNT = 8

/** 데모 인벤토리 슬롯: 칸 8개가 찬 상태(빈 칸 → 채움 캡처는 8 → 9) */
export const DEMO_INVENTORY_MAX_SLOTS = 50
export const DEMO_INVENTORY_USED = 8

/** 데모 체크인 위치: 광화문역(프로덕션 장소 좌표). 캡처 때 브라우저 위치와 고정 응답이 같은 값을 쓴다 */
export const DEMO_LOCATION = { latitude: 37.5716645, longitude: 126.976503 }
