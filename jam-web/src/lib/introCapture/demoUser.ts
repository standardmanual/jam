/**
 * /intro 캡처용 데모 유저 (티켓 20261130_2329 C-1). 전부 가공 값이다 — 실제 유저의 이름·사진·기록이 아니다.
 */
import type { MyChapterResult } from '@/lib/chapter/read'
import type { TodayLeftStatus, TodayRightStatus } from '@/lib/today/status'
import type { TopNavData } from '@/lib/topNavData'

export const DEMO_DISPLAY_NAME = '잼러너'

export const DEMO_TOP_NAV: TopNavData = {
  username: 'demo_runner',
  avatarUrl: null,
  stravaState: 'connected',
  hasUnreadNotifications: false,
}

export function buildDemoChapter(tribeName: string | null): MyChapterResult {
  return {
    ok: true,
    chapterNo: 3,
    chapterJam: 40,
    requiredJam: 100,
    nextChapterNo: 4,
    isLastChapter: false,
    progress: 0.4,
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
