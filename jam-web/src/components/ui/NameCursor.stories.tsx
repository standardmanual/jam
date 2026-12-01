import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import React from 'react';
import { expect } from 'storybook/test';
import { NameCursor } from './NameCursor';

const meta: Meta<typeof NameCursor> = {
  title: 'UI/Display/NameCursor',
  component: NameCursor,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          '다른 사용자를 나타내는 이름표 커서 — 티켓 20261130_1728. 화살표와 이름 캡슐이 같은 강조색 단색 면이고 글자는 `--base-neutral-900`이다. ' +
          '`tone`은 blue·purple·yellow·green·red. 눌리지 않고 `aria-hidden`이며 이름이 길어지면 한 줄로 늘어난다. 위치 이동은 놓는 쪽이 맡는다.',
      },
    },
  },
  args: { tone: 'blue', name: '이하루' },
};
export default meta;
type Story = StoryObj<typeof NameCursor>;

export const Blue: Story = {};

export const FiveTones: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 24, background: 'var(--background)', padding: 24 }}>
      <NameCursor tone="blue" name="이하루" />
      <NameCursor tone="purple" name="민" />
      <NameCursor tone="yellow" name="소" />
      <NameCursor tone="green" name="무리" />
      <NameCursor tone="red" name="아주긴이름의러너" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll('[aria-hidden="true"]').length).toBe(5);
  },
};
