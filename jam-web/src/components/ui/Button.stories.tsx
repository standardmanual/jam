import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import React from 'react';
import Button from './Button';
import { d } from '@/lib/i18n';

const meta: Meta<typeof Button> = {
  title: 'UI/Buttons/Button',
  component: Button,
  parameters: { layout: 'centered' },
};

export default meta;
type Story = StoryObj<typeof Button>;

const wide = (Story: React.ComponentType) => (
  <div style={{ width: 320 }}>
    <Story />
  </div>
);

/** 투데이 TopNav의 «동기화» 버튼 */
export const PrimarySubCompact: Story = {
  name: '기본 버튼 · 흰·회색 면 위용 · 아주 작게',
  args: { variant: 'primary', surface: 'sub', size: 'xs', children: d.today.syncButton },
};

/** 투데이 사용자 검색창의 «검색» 버튼 */
export const PrimarySubSmall: Story = {
  name: '기본 버튼 · 흰·회색 면 위용 · 작게',
  args: { variant: 'primary', surface: 'sub', size: 'sm', children: d.today.searchButton },
};

/** 믹스 화면 맨 위 배너의 «받기» 버튼 (폭은 글자만큼) */
export const PrimaryAuto: Story = {
  name: '기본 버튼 · 폭 자동',
  args: { variant: 'primary', children: d.combine.pendingBanner.action },
};

/** 배지 상세 하단의 «Strava에서 보기» 링크 버튼 (바깥 주소) */
export const PrimaryExternalLink: Story = {
  name: '기본 버튼 · 바깥 링크',
  args: {
    variant: 'primary',
    fullWidth: true,
    href: 'https://www.strava.com/activities/1',
    external: true,
    children: d.badges.viewOnStrava,
  },
  decorators: [wide],
};

/** 정지 안내 배너의 «문의» 버튼 */
export const PrimaryCompactFull: Story = {
  name: '기본 버튼 · 아주 작게 · 폭 전체',
  args: { variant: 'primary', surface: 'main', size: 'xs', fullWidth: true, children: d.suspension.bannerInquireCta },
  decorators: [wide],
};

/** 미션 상세 하단의 «참가하기» 버튼 */
export const PrimaryLarge: Story = {
  name: '기본 버튼 · 크게 · 폭 전체',
  args: { variant: 'primary', surface: 'main', size: 'lg', fullWidth: true, children: d.missions.joinButton },
  decorators: [wide],
};

/** 미션 참가 확인 시트에서 요청이 진행 중일 때의 버튼 */
export const PrimaryLoading: Story = {
  name: '기본 버튼 · 불러오는 중',
  args: { variant: 'primary', fullWidth: true, loading: true, children: d.missions.joinButtonPending },
  decorators: [wide],
};

/** 드랍 상세 시트에서 픽업할 수 없을 때의 «픽업» 버튼 */
export const PrimaryDisabled: Story = {
  name: '기본 버튼 · 비활성',
  args: { variant: 'primary', surface: 'main', fullWidth: true, disabled: true, children: d.drops.pickupButton },
  decorators: [wide],
};

/** 철학 페이지의 검정 바탕 위 «이메일 보내기» 버튼 */
export const PrimaryDark: Story = {
  name: '기본 버튼 · 어두운 바탕용',
  args: { variant: 'primary', surface: 'dark', href: 'mailto:sihyunrr@gmail.com', children: '이메일 보내기' },
  decorators: [
    (Story) => (
      <div style={{ background: 'var(--background-inverse)', padding: 24 }}>
        <Story />
      </div>
    ),
  ],
};

/** 드랍 상세 시트의 «취소» 버튼 */
export const Secondary: Story = {
  name: '보조 버튼 · 폭 전체',
  args: { variant: 'secondary', fullWidth: true, children: d.drops.cancel },
  decorators: [wide],
};

/** 다른 사용자 프로필에서 이미 팔로우 중일 때의 «팔로잉» 버튼 */
export const SecondarySubCompact: Story = {
  name: '보조 버튼 · 흰·회색 면 위용 · 아주 작게',
  args: { variant: 'secondary', surface: 'sub', size: 'xs', children: d.social.followingButton },
};

/** 포인트 내역 오류 뒤의 «다시 시도» 버튼 */
export const SecondarySub: Story = {
  name: '보조 버튼 · 흰·회색 면 위용',
  args: { variant: 'secondary', surface: 'sub', children: d.points.retry },
};

/** 캡슐 차단 카드의 안내 버튼 */
export const SecondaryCompact: Story = {
  name: '보조 버튼 · 아주 작게',
  args: { variant: 'secondary', size: 'xs', children: d.chapterGauge.blocked.cta },
};

/** 인벤토리의 «믹스» 링크 버튼 (앱 안 이동) */
export const SecondaryInternalLink: Story = {
  name: '보조 버튼 · 앱 안 링크',
  args: { variant: 'secondary', fullWidth: true, href: '/combine', children: d.inventory.combineButton },
  decorators: [wide],
};

/** 프로필 하단의 «로그아웃» 버튼 */
export const Outline: Story = {
  name: '외곽 버튼 · 폭 전체',
  args: { variant: 'outline', surface: 'main', fullWidth: true, children: d.profile.logoutButton },
  decorators: [wide],
};

/** 프로필 상단의 «편집» 버튼 */
export const OutlineCompact: Story = {
  name: '외곽 버튼 · 아주 작게',
  args: { variant: 'outline', surface: 'main', size: 'xs', children: d.profile.editButton },
};

/** 회원 탈퇴 시트의 «탈퇴하기» 버튼 */
export const Danger: Story = {
  name: '위험 버튼 · 폭 전체',
  args: { variant: 'danger', fullWidth: true, children: d.withdrawSheet.confirm },
  decorators: [wide],
};

/** 미션 상세 보상 조회 실패 안내의 «다시 시도» 버튼 */
export const Ghost: Story = {
  name: '글자 버튼',
  args: { variant: 'ghost', children: d.missions.pendingCard.retry },
};

/** 서비스 바탕(#262626) 위의 primary는 흰 알약이다(티켓 20261129_1513). 스토리북 캔버스가 바탕이라 기본 렌더가 그 모습이다. */
export const PrimaryOnPage: Story = {
  name: '바탕 위 — 흰 알약',
  args: { variant: 'primary', surface: 'main', fullWidth: true, children: d.badges.shareButtonLabel },
};

/** 흰·회색 면(카드) 위의 primary는 검정 알약이다. 면에 표식 클래스를 달아 같은 토큰 쌍이 면 위 값으로 되돌아오는 것을 보여 준다. */
export const PrimaryOnSurface: Story = {
  name: '카드 위 — 검정 알약',
  render: (args) => (
    <div className="bg-card-bg rounded-2xl p-4" style={{ width: 320 }}>
      <Button {...args} />
    </div>
  ),
  args: { variant: 'primary', surface: 'main', fullWidth: true, children: d.drops.permissionRetry },
};

/** 어두운 회색 알약(--btn-dark #404040 + 흰 글자) — 배지 상세 «공유하기»·컬렉션 상세 «모두 빼기»(티켓 20261129_1850). 바탕·카드·컬러 티켓 어디서나 같다. */
export const Dim: Story = {
  name: '어두운 회색 알약',
  args: { variant: 'dim', fullWidth: true, children: d.badges.shareButtonLabel },
};

/** 검정 알약(--background-inverse + 흰 글자) — 자리와 상관없이 같다(티켓 20261201_1132). 서비스 바탕 위에서는 알약이 묻히니 그 자리 주 행동은 `main`(흰 알약)을 쓴다. */
export const Inverse: Story = {
  name: '검정 알약 — 자리와 상관없이 고정',
  render: (args) => (
    <div className="flex flex-col gap-3" style={{ width: 320 }}>
      <div className="rounded-2xl p-4" style={{ background: 'var(--background)' }}><Button {...args} /></div>
      <div className="rounded-2xl bg-white p-4"><Button {...args} /></div>
      <div className="rounded-2xl p-4" style={{ background: 'var(--surface-on-inverse)' }}><Button {...args} /></div>
      <div className="rounded-2xl p-4" style={{ background: 'var(--surface-on-inverse)' }}><Button {...args} loading /></div>
      <div className="rounded-2xl p-4" style={{ background: 'var(--surface-on-inverse)' }}><Button {...args} disabled /></div>
    </div>
  ),
  args: { variant: 'inverse', size: 'xs', children: d.today.searchButton },
};

/** 알림 서클과 같은 면(--border)의 작은 보조 알약 — 프로필 «편집»(티켓 20261129_1632). 바탕 위에서는 한 단계 밝은 회색 + 흰 글자다. */
export const Subtle: Story = {
  name: '보조 알약 — 알림 서클과 같은 면',
  args: { variant: 'subtle', surface: 'main', size: 'xs', children: d.profile.editButton },
};
