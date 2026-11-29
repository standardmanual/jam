/**
 * 프로필 편집 화면의 구획 순서와 간격 눈금 (티켓 20261129_1853)
 *
 * 구획: ① 프로필 사진 ② 아이디·이름 ③ Strava 동기화 ④ 취소·저장. 간격은 구획 32(gap-8) > 입력 묶음 16(gap-4) > 라벨·설명 8(gap-2·mb-2).
 * 마지막 구획은 `mt-auto`로 화면 아래에 붙이지 않고, 왼쪽 취소·오른쪽 저장 순이다.
 *
 * 실행: cd jam-web && npx vitest run "src/app/(main)/profile/edit/__tests__/layoutSpacing.test.ts"
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const src = readFileSync(join(__dirname, '..', 'page.tsx'), 'utf8')
const code = src.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

describe('프로필 편집 구획 순서와 간격', () => {
  it('구획 사이는 32(gap-8)다', () => {
    expect(code).toContain('flex-1 flex flex-col px-4 pt-4 pb-6 gap-8')
  })

  it('구획 순서는 사진 → 아이디 → 이름 → Strava → 취소·저장이다', () => {
    const order = [
      code.indexOf('<AvatarPickButton'),
      code.indexOf('d.profileEdit.usernameLabel'),
      code.indexOf('d.profileEdit.nameLabel'),
      code.indexOf('<StravaSettingsSection'),
      code.indexOf('d.profileEdit.cancelButton'),
      code.indexOf('d.profileEdit.saveButton'),
    ]
    expect(order.every((n) => n > -1)).toBe(true)
    expect([...order].sort((a, b) => a - b)).toEqual(order)
  })

  it('라벨 아래는 8(mb-2), 입력 두 칸 사이는 16(gap-4), 사진 아래 설명은 8(gap-2)이다', () => {
    expect(code.match(/text-base text-muted mb-2/g)).toHaveLength(2)
    expect(code).not.toContain('mb-1">{d.profileEdit')
    expect(code).toContain('<div className="flex flex-col gap-4">')
    expect(code).toContain('<div className="flex flex-col items-center gap-2">')
  })

  it('취소·저장 구획은 화면 아래로 밀지 않는다(mt-auto 없음)', () => {
    expect(code).not.toContain('mt-auto')
  })
})
