/**
 * 서비스 기본 바탕 (티켓 20261129_1238, DS 반영 20261129_1406)
 * 서비스 기본 토큰이 블랙 계열이다(디스플레이 다크 모드가 아니다): --background가 #262626이고, 열 래퍼의 data-page-base가
 * 글자·선 변수를 밝은 값으로 덮으며, 흰 면·연한 면·색칠된 면은 안쪽에서 원래 값으로 되돌린다. 규칙은 DS 토큰 폴더의 page-base.css에 있다.
 * TopNav의 로고·글자는 바탕 위 글자 토큰(흰색)을 명시한다.
 *
 * 실행: cd jam-web && npx vitest run src/app/pageBase.test.ts
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = join(__dirname, '..', '..')
const read = (p: string) => readFileSync(join(root, p), 'utf8')
const semantic = read('design-system/tokens/semantic.css')
const globals = read('src/app/globals.css')
const pageBase = read('design-system/tokens/page-base.css')

describe('서비스 열 바탕', () => {
  it('--background가 neutral-800(#262626)이다', () => {
    expect(semantic).toMatch(/--background: var\(--base-neutral-800\);/)
    expect(read('design-system/tokens/primitive.css')).toMatch(/--base-neutral-800: #262626;/)
  })

  it('바탕 위·면 위 글자·선 값이 역할 토큰으로 정의돼 있다', () => {
    for (const name of ['--foreground-on-page', '--muted-on-page', '--border-on-page', '--foreground-on-surface', '--muted-on-surface', '--border-on-surface']) {
      expect(semantic).toContain(name + ':')
    }
  })
})

describe('data-page-base 규칙', () => {
  const block = pageBase.slice(pageBase.indexOf('[data-page-base] {'))

  it('열 래퍼가 글자·선 변수를 바탕용 값으로 덮는다', () => {
    expect(block).toMatch(/--foreground: var\(--foreground-on-page\)/)
    expect(block).toMatch(/--muted: var\(--muted-on-page\)/)
    expect(block).toMatch(/--border: var\(--border-on-page\)/)
  })

  it('흰 카드·회색 카드·탭바·색칠된 면은 원래 값으로 되돌린다', () => {
    for (const sel of ['.bg-card-bg', '.bg-surface', '.bg-background-secondary', '.jam-tabbar', '.t-tabs', 'var(--card-bg', 'var(--jam-']) {
      expect(block).toContain(sel)
    }
    expect(block).toMatch(/--foreground: var\(--foreground-on-surface\)/)
  })

  it('글자 유틸리티가 이기도록 components 레이어 안에 있다', () => {
    expect(pageBase).toMatch(/@layer components \{\s*\[data-page-base\] \{/)
  })

  it('서비스 전역 CSS와 DS 스타일이 같은 파일을 가져온다', () => {
    expect(globals).toContain('@import "../../design-system/tokens/page-base.css";')
    expect(read('design-system/styles.css')).toContain('@import "tokens/page-base.css";')
  })
})

describe('data-page-base를 다는 곳', () => {
  it.each([
    ['(main) 레이아웃', 'src/app/(main)/layout.tsx'],
    ['(legal) 레이아웃', 'src/app/(legal)/layout.tsx'],
    ['(onboarding) 레이아웃', 'src/app/(onboarding)/layout.tsx'],
    ['오류 화면', 'src/app/error.tsx'],
    ['접근 제한 화면', 'src/app/forbidden/page.tsx'],
    ['화면 전환 막', 'src/components/NavigationLoader.tsx'],
  ])('%s', (_name, file) => {
    expect(read(file)).toContain('data-page-base=""')
  })

  it('바탕색 패널 바텀시트도 같은 표식을 단다', () => {
    expect(read('src/components/ui/BottomSheet.tsx')).toContain("data-page-base={panelTone === 'background' ? '' : undefined}")
  })
})

describe('상단 바의 로고·글자는 바탕 위 글자 토큰(흰색)을 명시한다', () => {
  const nav = read('src/components/ui/TopNav.tsx')
  const bar = read('src/components/ui/TopNavBar.tsx')

  it('로고 마크와 로고 글자', () => {
    expect(nav).toContain('jam-logo-mark block h-5 bg-foreground-on-page')
    expect(nav).toContain('jam-logo-mark block h-6 bg-foreground-on-page')
    expect(nav).toContain('text-foreground-on-page')
  })

  it('뒤로가기·제목(TopNavBar)', () => {
    expect(bar).not.toContain("color: 'var(--foreground)'")
    expect(bar.match(/color: 'var\(--foreground-on-page\)'/g)?.length).toBe(3)
  })

  it('Tailwind 색 이름이 열려 있다', () => {
    expect(globals).toContain('--color-foreground-on-page: var(--foreground-on-page);')
  })
})

describe('스토리북도 같은 바탕이다', () => {
  const preview = read('.storybook/preview.tsx')
  it('기본 배경 #262626과 data-page-base 래퍼', () => {
    expect(preview).toContain("value: '#262626'")
    expect(preview).toContain('data-page-base=""')
  })
})

describe('지도는 밝은 면이다 (티켓 20261129_1640)', () => {
  it('MapView 루트가 data-light-surface라 마커 서클(--muted 회색)·라벨 글자가 면 위 값이다', () => {
    const map = read('src/components/map/MapView.tsx')
    expect(map).toContain('<div data-light-surface="" className="relative w-full h-full">')
    expect(map).toContain("const bg = hasDrops ? DROP_MARKER_ACTIVE_BG : 'var(--muted)'")
  })
})

describe('믹스 레시피 유의사항은 서비스 바탕이다 (티켓 20261129_1636)', () => {
  it('연한 회색 면(bg-background-secondary)이 아니라 bg-background다', () => {
    const combine = read('src/app/(main)/combine/CombineClient.tsx')
    expect(combine).toContain('<section className="flex-1 bg-background px-4 py-6" aria-labelledby="combine-notice-title">')
    expect(combine).not.toContain('flex-1 bg-background-secondary px-4 py-6')
  })
})
