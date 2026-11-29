/**
 * 어두운 서비스 열 (티켓 20261129_1238)
 * 서비스 열 바탕(--background)이 #262626이고, 열 래퍼의 data-page-dark가 글자·선 변수를 밝은 값으로 덮으며,
 * 흰 면·연한 면·색칠된 면은 안쪽에서 원래 값으로 되돌린다. 한 번에 되돌릴 때는 이 커밋을 revert한다(티켓 문서 참고).
 *
 * 실행: cd jam-web && npx vitest run src/app/pageDark.test.ts
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = join(__dirname, '..', '..')
const read = (p: string) => readFileSync(join(root, p), 'utf8')
const semantic = read('design-system/tokens/semantic.css')
const globals = read('src/app/globals.css')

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

describe('data-page-dark 규칙', () => {
  const block = globals.slice(globals.indexOf('[data-page-dark] {'), globals.indexOf('.jam-logo-mark'))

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
    expect(globals.slice(globals.indexOf('@layer components {'), globals.indexOf('[data-page-dark] {'))).toBeTruthy()
    expect(globals).toMatch(/@layer components \{\s*\[data-page-dark\] \{/)
  })
})

describe('data-page-dark를 다는 곳', () => {
  it.each([
    ['(main) 레이아웃', 'src/app/(main)/layout.tsx'],
    ['(legal) 레이아웃', 'src/app/(legal)/layout.tsx'],
    ['(onboarding) 레이아웃', 'src/app/(onboarding)/layout.tsx'],
    ['오류 화면', 'src/app/error.tsx'],
    ['접근 제한 화면', 'src/app/forbidden/page.tsx'],
    ['화면 전환 막', 'src/components/NavigationLoader.tsx'],
  ])('%s', (_name, file) => {
    expect(read(file)).toContain('data-page-dark=""')
  })

  it('바탕색 패널 바텀시트도 같은 표식을 단다', () => {
    expect(read('src/components/ui/BottomSheet.tsx')).toContain("data-page-dark={panelTone === 'background' ? '' : undefined}")
  })
})
