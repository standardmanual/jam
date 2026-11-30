/**
 * 배지 연출 오버레이의 JAM 카드(`jamEarned`) — 맨 마지막 카드와 라이브 리전 (티켓 20261025_2050, 방식은 티켓 20261130_1423에서 바꿨다)
 *
 * 동기화로 배지를 받았을 때 JAM 획득을 위쪽 알림 바가 아니라 캐러셀의 맨 마지막 카드(오렌지 원 안 숫자 + JAM 캡슐)로 둔다. 안내 문장(«{n} JAM을 받았어요»)은 화면에 그리지 않고 라이브 리전만 읽는다.
 * 배지 개수 공지를 대신하지 않고 뒤에 잇는다. `resultMessage`(캡슐 열기 결과)의 뜻은 바꾸지 않는다.
 *
 * 저장소에 jsdom이 없어(vitest `environment: 'node'`) 서버 렌더로 고정한다.
 *
 * 실행: cd jam-web && npx vitest run src/components/BadgeRevealOverlay.summary.test.tsx
 */
import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), prefetch: vi.fn(), refresh: vi.fn() }),
}))

import BadgeRevealOverlay, { type RevealBadge } from '@/components/BadgeRevealOverlay'
import { d, t } from '@/lib/i18n'

const ITEMS: RevealBadge[] = [
  { id: 'a', name: '들꽃', description: '길가에서 만났어요', imageUrl: null, rarity: 'common' },
  { id: 'b', name: '바람의 깃', description: '바람이 부는 날', imageUrl: null, rarity: 'rare' },
]
const SUMMARY = '1,240 JAM을 받았어요'
/** 헤더 패널만 가진 모서리 값(카드도 `--surface` 면을 쓰므로 면 색으로는 가를 수 없다) */
const HEADER_PANEL = 'rounded-b-2xl px-6 pb-4' // 헤더 패널의 아래 모서리·여백 클래스(티켓 20261126_2025에서 인라인 값을 클래스로 옮김)

interface RenderOptions {
  jamEarned?: number
  resultMessage?: string
  emptyMessage?: string
  items?: RevealBadge[]
  moreCount?: number
  open?: boolean
}

const render = ({ items = ITEMS, open = true, ...over }: RenderOptions = {}) =>
  renderToStaticMarkup(<BadgeRevealOverlay open={open} items={items} profileHref="/profile" onClose={() => {}} {...over} />)

/** 라이브 리전(`aria-live`) 안의 글자만 꺼낸다 */
const liveRegionText = (html: string) => /<div aria-live="polite" aria-atomic="true" class="sr-only">([^<]*)<\/div>/.exec(html)?.[1] ?? null

describe('BadgeRevealOverlay jamEarned — 맨 마지막 JAM 카드', () => {
  it('합계를 쉼표 숫자로 그리고, 아래 안내 문장은 화면에 그리지 않고 라이브 리전만 읽는다', () => {
    const html = render({ jamEarned: 1240 })
    expect(html).toContain('>1,240</span>')
    expect(html).not.toContain(`>${SUMMARY}</p>`)
    expect(liveRegionText(html)).toBe(`배지 2개를 획득했어요. ${SUMMARY}`)
  })

  it('위쪽 흰 알림 바(헤더 패널)는 더 그리지 않는다', () => {
    const html = render({ jamEarned: 1240 })
    expect(html).not.toContain(HEADER_PANEL)
  })

  it('JAM 카드는 배지 카드 뒤 맨 마지막이다', () => {
    const html = render({ jamEarned: 1240, moreCount: 3 })
    const lastBadge = html.lastIndexOf('바람의 깃')
    const more = html.indexOf('배지 3개를 더 획득했어요')
    const jam = html.indexOf('>1,240</span>')
    expect(lastBadge).toBeGreaterThan(-1)
    expect(more).toBeGreaterThan(lastBadge)
    expect(jam).toBeGreaterThan(more)
  })

  it('JAM 카드는 챕터 게이지와 같은 오렌지 원이고 숫자·캡슐 면은 어두운 트랙 색이다', () => {
    const html = render({ jamEarned: 1240 })
    expect(html).toContain('background:var(--capsule-fill)')
    expect(html).toContain('color:var(--capsule-track)')
    expect(html).toContain('background:var(--capsule-track)')
  })

  it('합계가 없거나 0이거나 이상한 값이면 JAM 카드가 없다(지금 그대로)', () => {
    for (const jamEarned of [undefined, 0, -1, Number.NaN]) {
      const html = render({ jamEarned })
      expect(html).not.toContain('JAM을 받았어요')
      expect(html).not.toContain(HEADER_PANEL)
    }
  })

  it('JAM 카드를 그려도 배지 카드는 그대로 나온다', () => {
    const html = render({ jamEarned: 1240 })
    expect(html).toContain('들꽃')
    expect(html).toContain('바람의 깃')
  })

  it('resultMessage가 있으면 resultMessage가 이기고 JAM 카드는 그리지 않는다', () => {
    const result = t(d.capsule.claimResult, { n: 2 })
    const html = render({ resultMessage: result, jamEarned: 1240 })
    expect(html).toContain(`>${result}</p>`)
    expect(html).not.toContain(SUMMARY)
  })
})

describe('BadgeRevealOverlay — 카드 면은 블랙', () => {
  it('모든 카드가 챕터 게이지 카드와 같은 블랙 면이고 흰 면(--surface)이 아니다', () => {
    const html = render({ jamEarned: 1240, moreCount: 3 })
    expect(html.match(/background:var\(--chapter-card-bg\)/g)?.length).toBe(4)
    expect(html).not.toMatch(/aria-hidden="(?:true|false)" style="[^"]*background:var\(--surface\)/)
  })

  it('닫기 X는 어두운 면용(surface dark) 밝은 아이콘이다', () => {
    const html = render()
    const buttons = [...html.matchAll(/<button[^>]*aria-label="닫기"[^>]*>/g)].map((m) => m[0])
    for (const button of buttons) expect(button).toContain('color:var(--snow)')
  })
})

describe('BadgeRevealOverlay — 카드마다 닫기 버튼', () => {
  it('카드 수만큼 닫기 버튼이 있고 각각 카드 안에 있다(스테이지에 하나만 고정하지 않는다)', () => {
    const html = render({ jamEarned: 1240, moreCount: 3 })
    // 배지 2장 + 전체 보기 1장 + JAM 1장
    expect(html.match(/data-reveal-close=""/g)?.length).toBe(4)
    expect(html.match(/aria-label="닫기"/g)?.length).toBe(4)
  })

  it('중앙 카드의 버튼만 탭 순서에 있다', () => {
    const html = render()
    const buttons = [...html.matchAll(/<button[^>]*aria-label="닫기"[^>]*>/g)].map((m) => m[0])
    expect(buttons).toHaveLength(2)
    expect(buttons[0]).toContain('tabindex="0"')
    expect(buttons[1]).toContain('tabindex="-1"')
  })
})

describe('BadgeRevealOverlay — «N 포인트» 조각 색 (티켓 20261104_2319)', () => {
  const POINT_SPAN = /<span class="text-point-text"[^>]*>1,240 포인트<\/span>/

  it('헤더 패널 문구의 포인트 조각만 point-text 오렌지로 칠하고 음성 안내 문자열은 그대로 둔다', () => {
    const result = '이번에 1,240 포인트 받았어요'
    const html = render({ resultMessage: result })
    expect(html).toMatch(POINT_SPAN)
    expect(html).toContain('이번에 <span class="text-point-text"')
    expect(liveRegionText(html)).toBe(result)
  })

  it('결과가 비었을 때 보여 주는 문구(emptyMessage)의 포인트 조각도 칠한다', () => {
    const html = render({ items: [], emptyMessage: '1,240 포인트는 돌려드렸어요' })
    expect(html).toMatch(POINT_SPAN)
    expect(html).toContain('</span>는 돌려드렸어요</p>')
  })

  it('포인트 조각이 없는 문구는 칠하지 않는다', () => {
    expect(render({ jamEarned: 1240 })).not.toContain('text-point-text')
  })
})

describe('BadgeRevealOverlay jamEarned — 라이브 리전', () => {
  it('배지 개수 뒤에 JAM 문장을 이어 읽는다', () => {
    expect(liveRegionText(render({ jamEarned: 1240 }))).toBe(`배지 2개를 획득했어요. ${SUMMARY}`)
  })

  it('상세를 싣지 못한 잔여 개수도 개수에 더한다', () => {
    expect(liveRegionText(render({ jamEarned: 1240, moreCount: 3 }))).toBe(`배지 5개를 획득했어요. ${SUMMARY}`)
  })

  it('JAM 합계가 없으면 개수 공지만 읽는다(지금 그대로)', () => {
    expect(liveRegionText(render())).toBe(t(d.badgeReveal.opened, { count: 2 }))
  })

  it('resultMessage가 있으면 라이브 리전은 지금처럼 resultMessage만 읽는다', () => {
    const result = t(d.capsule.claimResult, { n: 2 })
    expect(liveRegionText(render({ resultMessage: result, jamEarned: 1240 }))).toBe(result)
  })

  it('닫혀 있으면 아무것도 읽지 않는다', () => {
    expect(liveRegionText(render({ open: false, jamEarned: 1240 }))).toBe('')
  })
})
