/**
 * RankingListRow 선택 prop 시험 (티켓 20261111_2049)
 *
 * 홈 피드 랭킹보드 카드도 쓰는 공용 컴포넌트라, prop을 안 주면 지금 모양(검정 막대·«나» 칩)이 그대로여야 한다.
 */
import { describe, it, expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import RankingListRow from './RankingListRow'

const entry = { userId: 'u1', displayName: '러너', username: 'runner', avatarUrl: null, value: 5, rank: 2 }
const render = (extra: Record<string, unknown> = {}, isMe = true) =>
  renderToStaticMarkup(
    <RankingListRow entry={entry} maxValue={10} isMe={isMe} formatValue={(v) => `${v}km`} {...extra} />,
  ).replace(/<style[\s\S]*?<\/style>/g, '')

describe('RankingListRow — 기본값은 홈 랭킹보드 카드의 모양이다', () => {
  it('막대 채움은 --accent이고 내 행 표식은 «나» 칩이다', () => {
    const html = render()
    expect(html).toContain('background:var(--accent)')
    expect(html).not.toContain('var(--mission-accent)')
    expect(html).toContain('background:var(--accent-soft);color:var(--foreground)')
    expect(html).toContain('>나</span>')
    expect(html).not.toContain('role="img"')
  })
})

describe('RankingListRow — barColor·meMarker', () => {
  it('barColor를 주면 막대 채움 색이 바뀌고 --accent는 쓰지 않는다', () => {
    const html = render({ barColor: 'var(--mission-accent)' })
    expect(html).toContain('background:var(--mission-accent)')
    expect(html).not.toContain('background:var(--accent)')
  })

  it('meMarker="circle"이면 24px(size-6) 원이 막대 채움(barColor)과 같은 면이고 «나» 칩은 없다 (티켓 20261127_1145)', () => {
    const html = render({ meMarker: 'circle', barColor: 'var(--mission-ticket)' })
    expect(html).toContain('role="img" aria-label="나"')
    expect(html).toContain('size-6')
    expect(html).toContain('background:var(--mission-ticket);color:var(--ticket-text, var(--foreground))')
    expect(html).not.toContain('width:22px')
    expect(html).not.toContain('background:var(--accent-soft)')
  })

  it('rowTone을 안 주면 tint 행이고, onInverse이면 검정 카드 위 한 단계 밝은 행이다 (티켓 20261127_1145)', () => {
    expect(render()).toContain('background:var(--background-secondary)')
    const dark = render({ rowTone: 'onInverse' })
    expect(dark).toContain('background:var(--surface-on-inverse)')
    expect(dark).toContain('color:var(--snow)')
    expect(dark).not.toContain('background:var(--background-secondary)')
  })

  it('barShape를 안 주면 기존 플랫 막대(--border 트랙)이고, capsule이면 캡슐 트랙(--capsule-track)이다 (티켓 20261127_0020)', () => {
    const flat = render()
    expect(flat).toContain('background:var(--border)')
    expect(flat).not.toContain('var(--capsule-track)')
    const capsule = render({ barShape: 'capsule', barColor: 'var(--mission-accent)' })
    expect(capsule).toContain('background:var(--capsule-track)')
    expect(capsule).toContain('background:var(--mission-accent)')
    expect(capsule).not.toContain('background:var(--border)')
  })

  it('내 행이 아니면 표식이 없다', () => {
    const html = render({ meMarker: 'circle' }, false)
    expect(html).not.toContain('role="img"')
    expect(html).not.toContain('>나</span>')
  })
})
