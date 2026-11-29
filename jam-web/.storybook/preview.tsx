import type { Preview } from '@storybook/nextjs-vite'
import type { ReactNode } from 'react'

// 1. MODULAR 토큰 (colors / typography / spacing / radius / motion + base body styles)
import '../design-system/styles.css'

// 2. 서비스 globals (Noto Sans KR Google Fonts CDN + Tailwind v4 + 서비스 토큰 + 어드민 스코프)
//    design-system/styles.css 위에 덮어쓰므로 반드시 뒤에 import
import '../src/app/globals.css'

const preview: Preview = {
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },

    a11y: {
      test: 'todo',
    },

    // 서비스 기본 바탕은 블랙 계열이다(--background #262626, 티켓 20261129_1238). 디스플레이 다크 모드가 아니라 기본 토큰이라 전환은 없다.
    // 스토리북 배경 값은 CSS 변수를 못 읽어서 --background의 값(--base-neutral-800)을 직접 적는다. 토큰을 바꾸면 여기도 같이 바꾼다.
    backgrounds: {
      default: 'background',
      values: [
        { name: 'background', value: '#262626' },
      ],
    },

    // 기본 레이아웃: 중앙 정렬. 각 Story에서 'fullscreen' / 'padded'로 재정의 가능
    layout: 'centered',
  },

  decorators: [
    // MODULAR 컴포넌트 렌더 컨텍스트: 최소 너비 + 토큰 상속 보장
    (Story: () => ReactNode) => (
      // data-page-base: 서비스 열 래퍼와 같은 표식이다 — 바탕 위 글자는 밝은 값, 카드·면 위 글자는 어두운 값으로 그린다(page-base.css).
      <div data-page-base="" style={{ minWidth: 320, color: 'var(--foreground)', fontFamily: 'var(--font-family-base)', textWrap: 'balance', wordBreak: 'keep-all' }}>
        <Story />
      </div>
    ),
  ],
};

export default preview;
