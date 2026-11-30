/**
 * /intro 캡처 화면별 props 조립 (티켓 20261130_2329 C-1)
 *
 * 서버 페이지(`(main)/page.tsx`, `(main)/missions/[id]/page.tsx`)가 DB를 읽어 화면 컴포넌트에 넘기던 props를
 * 내보낸 컨텐츠·시나리오·데모 유저 값으로 만든다. 값만 받는 순수 함수다.
 */
import type { ComponentProps } from 'react'
import type ChapterGaugeSection from '@/components/chapter/ChapterGaugeSection'
import type TodayStatusStrip from '@/app/(main)/TodayStatusStrip'
import type TodayCardStack from '@/app/(main)/TodayCardStack'
import type MissionDetailClient from '@/app/(main)/missions/[id]/MissionDetailClient'
import { pickRewardBadges, type IntroContent } from './content'
import { buildDemoChapter, DEMO_DISPLAY_NAME, DEMO_LEFT_STATUS, DEMO_RIGHT_STATUS } from './demoUser'
import { buildScenarioFeedCard, buildScenarioMission } from './scenario'

export interface TodayScreenProps {
  displayName: string
  chapter: ComponentProps<typeof ChapterGaugeSection>['chapter']
  status: ComponentProps<typeof TodayStatusStrip>
  cards: ComponentProps<typeof TodayCardStack>['cards']
}

export function buildTodayProps(content: IntroContent): TodayScreenProps {
  const mission = buildScenarioMission(content)
  return {
    displayName: DEMO_DISPLAY_NAME,
    chapter: buildDemoChapter(content.tribes[0]?.name ?? null),
    status: { left: DEMO_LEFT_STATUS, right: DEMO_RIGHT_STATUS },
    cards: [buildScenarioFeedCard(mission)],
  }
}

export function buildMissionProps(content: IntroContent): ComponentProps<typeof MissionDetailClient> {
  return {
    mission: buildScenarioMission(content),
    conditionBullets: null,
    isParticipating: false,
    isCompleted: false,
    progressValue: 0,
    rewardBadges: pickRewardBadges(content, 2),
    lockedRewardRarities: [],
    pendingRewards: [],
    nightNotice: false,
    locked: false,
  }
}
