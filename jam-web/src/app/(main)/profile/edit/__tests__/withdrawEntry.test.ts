/**
 * 프로필 편집 맨 아래의 «탈퇴하기» 진입 (티켓 20261021_1249 3회, 채원 사전 판정 2026-10-21)
 *
 * 화면은 로드 뒤에만 그려지고(스피너 → 본문) 저장소에 jsdom이 없어, 이 화면은 소스를 읽어 판정이 정한 모양을 고정한다.
 * - 메일 링크(mailto)와 설명 캡션이 사라졌다
 * - 취소 아래에 일반 button이 있다: type="button", 가운데, text-sm text-muted 밑줄, 16px를 더 띄움(gap 8 + mt-4 = 약 24px), 최소 44px 높이, aria-haspopup="dialog"
 * - 누르면 탈퇴 시트가 열리고 시트는 이 화면이 렌더한다
 * - 저장은 기존 primary 알약, 취소는 기존 텍스트 버튼 그대로다(변경 없음)
 *
 * 실행: cd jam-web && npx vitest run "src/app/(main)/profile/edit/__tests__/withdrawEntry.test.ts"
 */
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, it, expect } from 'vitest'
import { d } from '@/lib/i18n'

const source = readFileSync(path.resolve(__dirname, '../page.tsx'), 'utf-8')

/** «탈퇴하기» 버튼 요소 하나(여는 태그부터 닫는 태그까지) */
const entryButton = (() => {
  const label = '{d.profileEdit.withdrawButton}'
  const end = source.indexOf(label)
  const start = source.lastIndexOf('<Button', end)
  return source.slice(start, source.indexOf('</Button>', end) + '</Button>'.length)
})()

describe('프로필 편집 — 탈퇴하기 진입', () => {
  it('메일 링크와 설명 캡션이 없다', () => {
    expect(source).not.toContain('mailto:')
    expect(source).not.toContain('withdrawLink')
    expect(source).not.toContain('withdrawCaption')
  })

  it('Button ghost xs이고 가운데 놓이며 누르는 높이 44px을 유지한다(티켓 20261126_1540)', () => {
    expect(entryButton).toContain('type="button"')
    expect(entryButton).toContain('variant="ghost"')
    expect(entryButton).toContain('size="xs"')
    expect(entryButton).toContain('self-center')
    expect(entryButton).toContain('min-h-11')
    expect(entryButton).toContain("minHeight: 'var(--touch-target-min)'")
    expect(entryButton).toContain('aria-haspopup="dialog"')
    expect(entryButton).not.toMatch(/text-link|text-danger|text-red/)
  })

  it('한국어 줄바꿈 클래스를 갖는다', () => {
    expect(entryButton).toContain('break-keep')
    expect(entryButton).toContain('wrap-break-word')
    expect(entryButton).toContain('whitespace-nowrap')
  })

  it('저장 아래로 16px를 더 띄운다 — 부모 gap-2 위에 mt-4 (취소·저장 구획은 mt-auto로 밀지 않는다, 티켓 20261129_1853)', () => {
    expect(entryButton).toContain('mt-4')
    expect(source).toMatch(/<div className="flex flex-col gap-2">\s*\{saveError/)
  })

  it('누르면 시트가 열리고 시트를 이 화면이 렌더한다', () => {
    expect(entryButton).toContain('onClick={() => setWithdrawSheetOpen(true)}')
    expect(source).toContain("import WithdrawSheet from '@/components/account/WithdrawSheet'")
    expect(source).toContain('<WithdrawSheet open={withdrawSheetOpen} onClose={() => setWithdrawSheetOpen(false)} />')
  })

  it('순서는 취소 → 저장 → 탈퇴하기다 (티켓 20261129_1853, 이전에는 저장 → 취소)', () => {
    const save = source.indexOf('{saving ? d.profileEdit.saving : d.profileEdit.saveButton}')
    const cancel = source.indexOf('{d.profileEdit.cancelButton}')
    const withdraw = source.indexOf('{d.profileEdit.withdrawButton}')
    expect(cancel).toBeGreaterThan(0)
    expect(cancel).toBeLessThan(save)
    expect(save).toBeLessThan(withdraw)
  })

  it('저장·취소는 한 줄에 반씩 — 저장은 primary, 취소는 secondary Button이다 (티켓 20261112_1626)', () => {
    expect(source).toContain('<div className="flex gap-2">')
    expect(source).toMatch(/<Button\s+variant="primary"\s+fullWidth\s+onClick=\{handleSave\}\s+disabled=\{!canSave\}/)
    expect(source).toMatch(/<Button\s+variant="secondary"\s+fullWidth\s+onClick=\{\(\) => router\.back\(\)\}/)
  })

  it('버튼 문구는 사전의 «탈퇴하기»다', () => {
    expect(d.profileEdit.withdrawButton).toBe('탈퇴하기')
  })
})
