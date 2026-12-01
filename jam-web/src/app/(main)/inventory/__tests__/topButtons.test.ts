/**
 * 인벤토리 상단 «믹스»·«등급 UP» 버튼의 모양 (티켓 20261130_1508)
 *
 * 서버 페이지는 의존이 많아 렌더하지 않고 소스 구조로 고정한다. 고정하는 것:
 * - 두 버튼 모두 어두운 알약(`--background-inverse` 면) 위에 오렌지(`--point-text`) 굵은 글자이고, 이전 흰 면(`bg-surface!`)이 없다.
 * - 새 색을 만들지 않고 기존 토큰 유틸리티만 쓴다(`bg-background-inverse`·`text-point-text`).
 *
 * 실행: cd jam-web && npx vitest run "src/app/(main)/inventory/__tests__/topButtons.test.ts"
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const page = readFileSync(join(__dirname, '..', 'page.tsx'), 'utf8').replace(/\{\/\*[\s\S]*?\*\/\}/g, '')

describe('인벤토리 상단 버튼', () => {
  it('믹스·등급 UP 두 버튼이 같은 어두운 알약 + 오렌지 굵은 글자 클래스를 쓴다', () => {
    const classes = [...page.matchAll(/<Button href="\/combine[^"]*" variant="dim" fullWidth aria-label=\{[^}]+\} className="([^"]+)">/g)].map((m) => m[1])
    expect(classes).toHaveLength(2)
    for (const cls of classes) {
      expect(cls).toContain('bg-background-inverse!')
      expect(cls).toContain('text-point-text!')
      expect(cls).toContain('font-bold!')
    }
    expect(classes[0]).toBe(classes[1])
  })

  it('보이는 글자는 MIX·UP 사전 키이고 화면 읽기 이름은 믹스·등급 UP 사전 키다(티켓 20261201_1045)', () => {
    expect(page).toContain('{d.inventory.topMixLabel}')
    expect(page).toContain('{d.inventory.topTierUpLabel}')
    expect(page).toContain('aria-label={d.inventory.combineButton}')
    expect(page).toContain('aria-label={d.combine.tierUp.title}')
  })

  it('이전 흰 면 덮어쓰기(bg-surface!)는 더 쓰지 않는다', () => {
    expect(page).not.toContain('bg-surface!')
  })
})
