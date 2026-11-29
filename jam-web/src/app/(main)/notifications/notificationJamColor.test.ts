/**
 * 알림 문구 속 «N JAM» 조각의 오렌지 (티켓 20261129_2118)
 *
 * 알림 본문 컴포넌트는 의존이 많아 렌더하지 않고 소스 구조로 고정한다: 알림 화면만 `pointify`의 `includeJam`을 켜고,
 * 다른 화면(동기화 결과 오버레이)은 켜지 않는다.
 *
 * 실행: cd jam-web && npx vitest run "src/app/(main)/notifications/notificationJamColor.test.ts"
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const strip = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

describe('알림 문구의 JAM 조각 색', () => {
  it('알림 본문은 볼드·일반 조각 모두 includeJam을 켠다', () => {
    const src = strip(readFileSync(join(__dirname, 'NotificationsClient.tsx'), 'utf8'))
    const calls = src.match(/pointify\(token\.text[^)]*\)/g) ?? []
    expect(calls).toHaveLength(2)
    for (const call of calls) expect(call).toContain('includeJam: true')
  })

  it('동기화 결과 오버레이는 includeJam을 켜지 않는다', () => {
    const src = strip(readFileSync(join(__dirname, '..', '..', '..', 'components', 'BadgeRevealOverlay.tsx'), 'utf8'))
    expect(src).not.toContain('includeJam')
  })
})
