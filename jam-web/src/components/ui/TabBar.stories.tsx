import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import TabBar, { TabBarStatic } from './TabBar';

const meta: Meta<typeof TabBar> = {
  title: 'UI/Navigation/TabBar',
  component: TabBar,
  parameters: { layout: 'fullscreen' },
  args: { username: null },
};

export default meta;
type Story = StoryObj<typeof TabBar>;

const at = (pathname: string) => ({
  nextjs: { appDirectory: true, navigation: { pathname, query: {} } },
});

/** 서비스 레이아웃 하단 탭바 — 홈(`/`)이 선택된 화면 */
export const Today: Story = {
  name: '홈 선택',
  parameters: at('/'),
};

/** 서비스 레이아웃 하단 탭바 — 배지(`/badges`)가 선택된 화면 */
export const Badges: Story = {
  name: '배지 선택',
  parameters: at('/badges'),
};

/** 서비스 레이아웃 하단 탭바 — 체크인 지도(`/drops`)가 선택된 화면 */
export const Drops: Story = {
  name: '체크인 선택',
  parameters: at('/drops'),
};

/** 서비스 레이아웃 하단 탭바 — 미션(`/missions`)이 선택된 화면 */
export const Missions: Story = {
  name: '미션 선택',
  parameters: at('/missions'),
};

/** 서비스 레이아웃 하단 탭바 — 인벤토리(`/inventory`)가 선택된 화면 */
export const Inventory: Story = {
  name: '인벤토리 선택',
  parameters: at('/inventory'),
};

/** 표시 전용 변형: 링크·경로 판정 없이 부모 안에 놓이고, 켜진 칸을 prop으로 받는다. 검정 무대 위에서 쓴다(`/intro`) */
export const Static: Story = {
  name: '표시 전용: 다섯 칸',
  render: () => (
    <div style={{ display: 'grid', placeItems: 'center', minHeight: 160, background: 'var(--intro-stage-background)' }}>
      <TabBarStatic activeHref="/" />
    </div>
  ),
};

/** 표시 전용 변형: 칸 폭은 그대로 두고 캡슐 면·나머지 칸이 투명해지며, 켜진 칸은 바탕 위 글자색이 된다 */
export const StaticOnlyActive: Story = {
  name: '표시 전용: 켜진 칸만 남김',
  render: () => (
    <div style={{ display: 'grid', placeItems: 'center', minHeight: 160, background: 'var(--intro-stage-background)' }}>
      <TabBarStatic activeHref="/" onlyActive />
    </div>
  ),
};
