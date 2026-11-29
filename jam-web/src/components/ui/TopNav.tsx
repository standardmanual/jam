'use client'

import { useRouter } from 'next/navigation'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { TopNavBar as DsTopNav } from '@/components/ui/TopNavBar'
import { useTopNavData } from '@/lib/topNavData'
import { goBackOrPush } from '@/lib/appHistory'
import SyncButton from '@/components/SyncButton'
import Button from '@/components/ui/Button'
import NotificationBell from '@/components/ui/NotificationBell'
import SyncIconButton from '@/components/ui/SyncIconButton'
import Avatar from '@/components/ui/Avatar'
import { d } from '@/lib/i18n'

/**
 * SuperHi Plus 상단 네비게이션 (iOS HIG Navigation Bar 패턴)
 *
 * 20260820_009: 실연결 — `@/components/ui/TopNavBar`(모듈러 캐노니컬 스펙)를
 * 내부에서 렌더링하고, Next.js 전용 라우팅(backHref → router.push)과 서비스 타이틀
 * 크기(16px, 일반체)만 이 래퍼에서 매핑한다.
 *
 * backHref를 그대로 ds에 전달하지 않는 이유: `badges/[id]/page.tsx` 등 6개 호출처가
 * 서버 컴포넌트라 함수 prop(onBack)을 직접 정의해 넘길 수 없다 — 대신 이 파일이
 * 'use client' 경계에서 backHref(string, 직렬화 가능)를 받아 router.push로 변환한
 * onBack을 만들어 ds에 넘긴다. 이 과정에서 <Link>의 prefetch/우클릭-새탭 열기 같은
 * 앵커 시맨틱은 사라지고 button 기반 프로그래매틱 이동으로 바뀐다(뒤로가기 버튼이라
 * 실사용 영향은 낮다고 판단 — 완료 기록 참고).
 *
 * - 배경: 기본값은 불투명 --background(#262626)다(티켓 20261108_1940, 색 변경 20261129_1238) — 서비스 열 바탕과 같은 면이다. 로고·로고 글자·뒤로가기·제목은 바탕 위 글자 토큰(--foreground-on-page, 흰색)이다(티켓 20261129_1406).
 *   DS TopNav는 건드리지 않고 이 래퍼가 `headerStyle`의 기본 background만 채운다. 호출부가 넘긴
 *   `headerStyle.background`가 있으면 그쪽이 이긴다(예: 배지 상세의 테마 배경) / 텍스트: --foreground
 * - elevation: 보더/드롭섀도 없음(20260816_012) — 헤더와 본문이 같은 바탕이라 구분선도 없다
 * - 뒤로가기: onBack 우선, 미지정 시 앱 내부 히스토리가 있으면 router.back()으로 직전 상태(탭·필터·스크롤)를
 *   복원하고, 직접 진입(새 탭·외부 유입)이면 backHref(없으면 '/')로 폴백한다 (티켓 20261125_1136)
 * - 터치 영역: chevron / rightSlot 모두 최소 44×44pt
 *
 * 20260824_021: 알림 종 주입 — 우측 슬롯 합성(`rightSlot = <>{호출부 값}{알림 종}</>`).
 * 종을 **뒤에** 붙여야 아바타 바로 왼쪽에 온다. 노출 범위는 화면 목록을 하드코딩하지 않고
 * **"back chevron이 없는 루트 화면"**(`logo` 또는 `showBack={false}`)이라는 규칙으로 판정한다 —
 * 호출부를 손대지 않아도 되고, 나중에 루트 화면이 늘어나도 알아서 따라온다(PRD §6-4).
 *
 * 20260824_010: 전 페이지 3분할 확장 — 이 래퍼가 로그인 유저 컨텍스트(`useTopNavData`,
 * `(main)/layout.tsx`가 주입)를 읽어 중앙 슬롯(스트라바 동기화 버튼)과 우측 아바타
 * 슬롯을 호출부 변경 없이 자동으로 채운다("서비스 래퍼에서 기본 주입" 판정). 호출부는
 * 필요 시 `logo` prop만 추가로 넘기면 된다(탭 최상위 목록 페이지용, 로고로 back+title
 * 대체). 본인 프로필처럼 TopNav 자체를 렌더링하지 않는 화면은 영향 없음.
 *
 * 20260831_2106: `/drops`도 다른 탭 최상위 화면과 동일한 `logo` 모드로 TopNav를 렌더링한다.
 * 노치까지 채우는 풀블리드 지도를 위해 처음엔 의도적으로 뺐던 결정(2026-07-29 `1d7a8d55`)을
 * 뒤집었다 — 지도 상단 일부가 TopNav에 가려지는 트레이드오프를 감수한다.
 *
 * 20260901_1926: DS TopNav의 props API를 이 래퍼 기준으로 재정렬(`logoSlot`→`logo`,
 * `style`→`headerStyle`, `avatarSlot` 제거·rightSlot으로 합성, `titleSize` 등 4개
 * 타이포 오버라이드 prop 제거 — 이 래퍼가 항상 동일한 고정값(body 16px)으로만 오버라이드
 * 하고 있었기 때문에 그 값을 DS 기본값으로 흡수). `centerSlot`은 도메인 결합(스트라바
 * 동기화 버튼) 콘텐츠라 서비스 TopNavProps에는 노출하지 않고 DS 전용 slot으로 남겼다.
 *
 * @summary 서비스의 상단 바다. 뒤로가기·제목·동기화·알림 종·아바타를 얹고 메인 화면 대부분에서 쓴다.
 */
export interface TopNavProps {
  title?: string
  /** 커스텀 뒤로가기 핸들러. 지정하면 기본 뒤로가기보다 우선한다(예: 알림함 출처 강제 복귀) */
  onBack?: () => void
  /** 직접 진입(앱 내부 히스토리 없음) 시 폴백 이동 경로. 앱 내 이동으로 진입했다면 router.back()이 우선한다 */
  backHref?: string
  /** 우측 액션 슬롯 (버튼/링크 등). 44×44pt는 슬롯 내부에서 보장할 것. 아바타보다 앞에 놓인다. */
  rightSlot?: ReactNode
  /**
   * 뒤로가기 노출 여부. 기본 true.
   * 탭바로 직접 진입하는 루트 화면(예: 본인 프로필)에서는 false로 두어
   * 되돌아갈 곳이 없는 chevron이 뜨지 않게 합니다.
   */
  showBack?: boolean
  /** header 엘리먼트에 적용할 인라인 스타일. bg/color 오버라이드에 사용. */
  headerStyle?: React.CSSProperties
  /**
   * true면 좌측에 back+title 대신 Jam 로고를 노출한다(탭 최상위 목록 페이지 전용:
   * 홈/배지/미션/인벤토리). title/showBack/onBack/backHref는 이때 무시된다.
   */
  logo?: boolean
  /**
   * `logo`와 함께 쓴다. 값이 있으면 좌측에 Jam 로고(작게) 옆에 이 한글 탭 이름을 함께 보인다(배지·체크인·미션·인벤토리,
   * 사용자 지시 2026-11-11, 티켓 20261111_1100). 로고는 홈 링크이고 글자는 누르지 않는다 — 탭 이동은 하단 탭바가 맡는다.
   * 값이 없으면 로고만 지금 크기(26px)로 보인다(홈·내 프로필).
   */
  logoText?: string
  /**
   * 값이 있으면 중앙 슬롯을 stravaState 분기(SyncButton·다시 동기화·동기화 시작 버튼) 대신 이
   * 노드로 교체한다. 온보딩 퀘스트 `sync` 차례 전용(티켓 20260927_2331) — 호출부는
   * 홈(`page.tsx`)만 넘긴다.
   */
  centerSlotOverride?: ReactNode
  /**
   * 동기화 버튼 모양(티켓 20261114_1349). 기본 `icon` — 중앙 슬롯을 비우고 우측에서 종 왼쪽에 아이콘 서클을 둔다.
   * `pill`은 중앙 슬롯의 «동기화» 글자 알약(지금 모양)이고 홈(`page.tsx`)만 넘긴다.
   * `centerSlotOverride`가 있으면 모양과 무관하게 중앙 슬롯에 그 노드를 쓴다.
   */
  syncStyle?: 'icon' | 'pill'
}

export default function TopNav({ title = '', onBack, backHref, rightSlot, showBack = true, headerStyle, logo = false, logoText, centerSlotOverride, syncStyle = 'icon' }: TopNavProps) {
  const router = useRouter()
  const { username, avatarUrl, stravaState } = useTopNavData()

  const handleBack = onBack ?? (() => goBackOrPush(router, backHref ?? '/'))
  const profileHref = username ? `/${username}` : '/profile'

  const avatarSlot = (
    <Link
      href={profileHref}
      aria-label={d.profile.title}
      className="w-11 h-11 rounded-full flex items-center justify-center shrink-0 active:scale-95 transition-transform duration-100"
    >
      <Avatar
        src={avatarUrl}
        alt={d.profile.avatarAlt}
        size={36}
        iconClassName="w-4 h-4"
        className={avatarUrl ? '' : 'bg-surface border border-border text-foreground'}
      />
    </Link>
  )

  // 알림 종은 **TopNav가 렌더되는 모든 화면**에 붙는다 (20260825 확정).
  // centerSlot(동기화)·아바타가 조건 없이 항상 렌더되므로 종만 화면마다
  // 나타났다 사라지면 우측 구성이 들쭉날쭉해진다. 셋을 한 세트로 묶어 일관되게 둔다.
  // 호출부가 rightSlot을 쓰는 화면(예: 배지 상세 공유 버튼)은 [공유버튼][종][아바타]가 된다.
  // `/drops`도 20260831_2106부터 TopNav를 렌더링하므로 알림 종이 함께 노출된다.
  //
  // 20260901_1926: DS TopNav의 `avatarSlot`이 제거되면서(rightSlot과 같은 flex 컨테이너
  // 안에서 바로 뒤에 이어 렌더링되던 자리였을 뿐이라 시각적 변화 없음) 아바타도 여기서
  // 함께 합성한다.
  // 20261114_1349: syncStyle이 icon이면 동기화 서클이 [호출부 rightSlot][동기화][종][아바타] 순으로 종 앞에 붙는다.
  const isIconSync = syncStyle === 'icon'
  const syncCircle = isIconSync ? (
    stravaState === 'connected' ? (
      <SyncButton username={username} variant="icon" />
    ) : (
      <SyncIconButton
        label={stravaState === 'disconnected_error' ? d.stravaConnection.topNavReconnect : d.today.syncButton}
        onClick={() => {
          window.location.href = '/api/strava/auth'
        }}
      />
    )
  ) : null

  const composedRightSlot = (
    <>
      {rightSlot}
      {syncCircle}
      <NotificationBell />
      {avatarSlot}
    </>
  )

  // 20260828_1548: 베타테스트 VOC 임시 채널로 로고 옆에 '문의' 버튼을 두었다.
  // 20261031_1302: 그 입구를 푸터의 «문의» 링크(Footer.tsx)로 옮겼다. 로고만 남는다.
  const logoNode = logo && logoText ? (
    // 로고 + 탭 이름(사용자 지시 2026-11-11, 티켓 20261111_1100): 로고(높이 20px)와 글자(18px 굵게)가 한 줄에서 세로 가운데로 놓인다.
    // 로고는 그대로 홈 링크이고 글자는 누르지 않는다. 한글은 줄 상자 안에서 아래로 치우쳐 보여 글자만 1px 올린다.
    <div className="flex items-center gap-2 shrink-0">
      <Link href="/" aria-label="홈으로 이동" className="shrink-0 flex items-center">
        <span aria-hidden="true" className="jam-logo-mark block h-5 bg-foreground-on-page" />
      </Link>
      <span className="text-lg font-bold leading-none text-foreground-on-page relative -top-px">{logoText}</span>
    </div>
  ) : logo ? (
    <Link href="/" aria-label="홈으로 이동" className="shrink-0">
      {/* 로고 PNG는 흰색 한 색이다 — 알파만 마스크로 쓰고 색은 바탕 위 글자 토큰(--foreground-on-page, 흰색)으로 칠한다(티켓 20261129_1406).
          접근 가능한 이름은 바깥 Link의 aria-label이 맡는다. */}
      <span aria-hidden="true" className="jam-logo-mark block h-6 bg-foreground-on-page" />
    </Link>
  ) : null

  // 미연동 유저도 동기화 버튼을 항상 본다 — 누르면 스트라바 연결 플로우(OAuth 시작 라우트)로
  // 이동한다. 연동 유저는 기존 SyncButton과 동일하게 수동 동기화를 트리거한다(20260824_010).
  // 오류로 끊긴 유저(disconnected_error)는 같은 자리에 «다시 동기화»를 본다(티켓 20261017_1422).
  // 유저가 직접 끊은 경우(disconnected_user)와 none은 동기화 시작 버튼이다.
  // centerSlotOverride가 있으면(온보딩 퀘스트 sync 차례) 연동 여부와 무관하게 그 값을 쓴다.
  const centerSlot =
    centerSlotOverride ??
    (isIconSync ? null : stravaState === 'connected' ? (
      <SyncButton username={username} />
    ) : (
      <Button
        variant="primary"
        surface="sub"
        size="xs"
        onClick={() => {
          window.location.href = '/api/strava/auth'
        }}
      >
        {stravaState === 'disconnected_error' ? d.stravaConnection.topNavReconnect : d.today.syncButton}
      </Button>
    ))

  return (
    <DsTopNav
      title={title}
      showBack={logo ? false : showBack}
      onBack={handleBack}
      rightSlot={composedRightSlot}
      logo={logoNode}
      centerSlot={centerSlot}
      headerStyle={{ background: 'var(--background)', ...headerStyle }}
    />
  )
}
