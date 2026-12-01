/**
 * @vitest-environment jsdom
 *
 * /intro 캡처 미니 모드 변환 (티켓 20261201_1850 C-7)
 * 가짜 DOM으로 변환 규칙(막대·유지 목록·배지 그림 허용 목록·지도 제외)과 재적용·완료 표식을 확인하고,
 * `/intro` 번들이 변환 코드를 가져오지 않는지 import 그래프로 확인한다.
 * 실행: cd jam-web && npx vitest run src/lib/introCapture/__tests__/introCaptureMini.test.ts
 */
import fs from 'node:fs'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { applyMini, guardWrappedText, injectMiniStyle, MINI_KEEP_BUTTON_MAX_TEXT, MINI_BADGE_IMAGE_SELECTORS, MINI_BADGE_SCALE, MINI_KEEP_SELECTOR, startMini } from '../CaptureMini'

const SCREEN = `
<header><h1>JAM</h1><nav><a href="/x">투데이 메뉴</a></nav></header>
<main>
  <h2>섹션 제목</h2>
  <a href="/missions/a" data-card>
    <img data-kind="cover" src="/images/today_cards/cover.webp" />
    <img data-kind="mission" src="/images/ops-inbox/mission.webp" />
    <img data-kind="badge" src="/images/badges/factions/a.webp" />
    <img data-kind="itembook" src="/images/item_books/b.webp" />
    <img data-kind="avatar" src="/images/avatars/me.webp" />
    <p data-body>카드 설명 글자</p>
    <span data-num>3</span>
  </a>
  <button data-cta>동기화</button>
  <div role="tab">활동</div>
  <div data-map data-fake-map-ready="true"><span data-marker>마커</span><img data-kind="map" src="/intro/map/base.webp" /></div>
</main>
<div class="jam-tabbar"><span>투데이</span></div>
`

let doc: Document
beforeEach(() => {
  document.head.innerHTML = ''
  document.documentElement.removeAttribute('data-mini-ready')
  document.body.innerHTML = SCREEN
  doc = document
})
afterEach(() => {
  vi.useRealTimers()
})

const bars = () => [...doc.querySelectorAll('[data-mini-bar]')].map((el) => el.textContent)

describe('미니 변환: 글자', () => {
  it('유지 목록 밖 글자는 막대(data-mini-bar)로 바뀌고, 유지 글자는 그대로다', () => {
    applyMini(doc)
    expect(bars()).toEqual(['카드 설명 글자', '3'])
    for (const kept of ['h1', 'h2', 'nav a', '[data-cta]', "[role='tab']", '.jam-tabbar span']) {
      const el = doc.querySelector(kept)
      expect(el?.closest('[data-mini-bar]')).toBeNull()
      expect(el?.querySelector('[data-mini-bar]')).toBeNull()
    }
  })

  it('유지 목록은 button·tab·h1·h2·header·nav·.jam-tabbar다', () => {
    expect(MINI_KEEP_SELECTOR.split(',').map((s) => s.trim())).toEqual(['button', "[role='tab']", 'h1', 'h2', 'header', 'nav', '.jam-tabbar'])
  })

  it('막대는 글자를 투명하게 하고 배경으로 막대를 그린다(스타일은 문서에 한 번만 들어간다)', () => {
    applyMini(doc)
    injectMiniStyle(doc)
    injectMiniStyle(doc)
    const styles = doc.querySelectorAll('#intro-capture-mini-style')
    expect(styles).toHaveLength(1)
    const css = styles[0].textContent ?? ''
    expect(css).toContain('-webkit-text-fill-color: transparent')
    expect(css).toMatch(/color-mix\(in srgb, currentColor var\(--mini-bar-alpha\), transparent\)/)
    expect(css).toMatch(/box-decoration-break: clone/)
    expect(css).toMatch(/\[data-mini-short\]\s*\{[^}]*min-width: 0\.7em/)
  })

  it('두 글자 이하(숫자·시간)는 최소 폭을 주는 표식이 붙는다', () => {
    applyMini(doc)
    expect(doc.querySelector('[data-num] [data-mini-bar]')?.hasAttribute('data-mini-short')).toBe(true)
    expect(doc.querySelector('[data-body] [data-mini-bar]')?.hasAttribute('data-mini-short')).toBe(false)
  })

  it('지도 안의 글자(마커)는 막대로 바꾸지 않는다', () => {
    applyMini(doc)
    expect(doc.querySelector('[data-marker]')?.closest('[data-mini-bar]')).toBeNull()
    expect(doc.querySelector('[data-marker]')?.parentElement?.querySelector('[data-mini-bar]')).toBeNull()
  })

  it('두 번 적용해도 막대를 겹쳐 감싸지 않는다', () => {
    applyMini(doc)
    applyMini(doc)
    expect(doc.querySelectorAll('[data-mini-bar] [data-mini-bar]')).toHaveLength(0)
    expect(bars()).toHaveLength(2)
  })

  it('원본 글자 노드는 그대로 막대 안에 남아 textContent가 같다(선택자가 글자로 요소를 찾아도 맞는다)', () => {
    const before = doc.body.textContent
    applyMini(doc)
    expect(doc.body.textContent).toBe(before)
  })
})

describe('미니 변환: 버튼 안 글자 길이', () => {
  it('짧은 버튼 글자(CTA·칩)는 그대로 두고, 긴 글자의 버튼(목록 행)은 막대로 바꾼다', () => {
    document.body.innerHTML = `<button id="cta">참가하기</button><button id="row"><span>${'가'.repeat(MINI_KEEP_BUTTON_MAX_TEXT + 1)}</span></button><nav><button id="navbtn">${'나'.repeat(MINI_KEEP_BUTTON_MAX_TEXT + 5)}</button></nav>`
    applyMini(document)
    expect(document.querySelector('#cta [data-mini-bar]')).toBeNull()
    expect(document.querySelector('#row [data-mini-bar]')).not.toBeNull()
    expect(document.querySelector('#navbtn [data-mini-bar]')).toBeNull()
  })
})

describe('미니 변환: 그림', () => {
  const style = (kind: string) => (doc.querySelector(`img[data-kind="${kind}"]`) as HTMLElement).style.transform

  it('배지·아이템북 그림만 scale(0.7)이 걸린다', () => {
    applyMini(doc)
    expect(style('badge')).toBe(`scale(${MINI_BADGE_SCALE})`)
    expect(style('itembook')).toBe(`scale(${MINI_BADGE_SCALE})`)
  })

  it('홈 피드 카드 표지·미션 표지·지도·아바타에는 변환이 걸리지 않는다', () => {
    applyMini(doc)
    for (const kind of ['cover', 'mission', 'map', 'avatar']) expect(style(kind)).toBe('')
  })

  it('줄이는 경로는 허용 목록 두 개뿐이다(표지를 빼는 방식이 아니다)', () => {
    expect(MINI_BADGE_IMAGE_SELECTORS).toEqual(['img[src*="/images/badges/"]', 'img[src*="/images/item_books/"]'])
  })

  it('새 그림 경로는 기본이 «줄이지 않음»이다', () => {
    doc.body.insertAdjacentHTML('beforeend', '<img data-kind="new" src="/images/brand_new/x.webp" />')
    applyMini(doc)
    expect(style('new')).toBe('')
  })

  it('이미 transform이 있는 배지 그림은 뒤에 이어 붙이고 두 번 적용해도 한 번만 건다', () => {
    const img = doc.querySelector('img[data-kind="badge"]') as HTMLElement
    img.style.transform = 'rotate(5deg)'
    applyMini(doc)
    applyMini(doc)
    expect(img.style.transform).toBe(`rotate(5deg) scale(${MINI_BADGE_SCALE})`)
  })
})

describe('미니 변환: 막대로 감싼 글자를 React가 지우고 끼워 넣을 때', () => {
  it('막대로 감싼 글자를 원래 부모에서 지우면 오류 없이 막대째 지워진다', () => {
    document.body.innerHTML = '<div id="p"><p id="q">본문 글자</p></div>'
    const p = document.getElementById('p') as HTMLElement
    const q = document.getElementById('q') as HTMLElement
    const text = q.firstChild as Text
    applyMini(document)
    const undo = guardWrappedText()
    try {
      expect(() => q.removeChild(text)).not.toThrow()
      expect(q.querySelector('[data-mini-bar]')).toBeNull()
      expect(p.contains(q)).toBe(true)
    } finally {
      undo()
    }
  })

  it('막대로 감싼 글자 앞에 끼워 넣어도 오류가 없고 막대 앞에 놓인다', () => {
    document.body.innerHTML = '<p id="q">본문 글자</p>'
    const q = document.getElementById('q') as HTMLElement
    const text = q.firstChild as Text
    applyMini(document)
    const undo = guardWrappedText()
    try {
      const mark = document.createElement('i')
      expect(() => q.insertBefore(mark, text)).not.toThrow()
      expect(q.firstChild).toBe(mark)
    } finally {
      undo()
    }
  })

  it('정리 함수를 부르면 원래 동작으로 돌아간다', () => {
    const remove = Node.prototype.removeChild
    const insert = Node.prototype.insertBefore
    guardWrappedText()()
    expect(Node.prototype.removeChild).toBe(remove)
    expect(Node.prototype.insertBefore).toBe(insert)
  })
})

describe('미니 변환: 재적용과 완료 표식', () => {
  it('첫 적용 뒤에야 data-mini-ready가 붙고, 새 DOM이 생기면 지워졌다가 다시 적용된 뒤 붙는다', async () => {
    vi.useFakeTimers()
    const stop = startMini(doc, 100)
    const html = doc.documentElement
    expect(html.hasAttribute('data-mini-ready')).toBe(false)
    expect(bars()).toEqual([])
    vi.advanceTimersByTime(100)
    expect(html.hasAttribute('data-mini-ready')).toBe(true)
    expect(bars()).toEqual(['카드 설명 글자', '3'])

    // 화면이 바뀌어 새 글자가 들어온다
    doc.body.insertAdjacentHTML('beforeend', '<p data-new>새 화면 글자</p>')
    await Promise.resolve() // MutationObserver 콜백
    expect(html.hasAttribute('data-mini-ready')).toBe(false)
    vi.advanceTimersByTime(100)
    expect(html.hasAttribute('data-mini-ready')).toBe(true)
    expect(doc.querySelector('[data-new] [data-mini-bar]')).not.toBeNull()

    stop()
    expect(html.hasAttribute('data-mini-ready')).toBe(false)
  })
})

describe('/intro 번들에는 미니 변환 코드가 없다', () => {
  const SRC = path.resolve(__dirname, '../../..')
  const resolveImport = (from: string, spec: string): string | null => {
    const base = spec.startsWith('@/') ? path.join(SRC, spec.slice(2)) : spec.startsWith('.') ? path.resolve(path.dirname(from), spec) : null
    if (!base) return null
    for (const candidate of [base, `${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts'), path.join(base, 'index.tsx')]) {
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate
    }
    return null
  }

  it('/intro 페이지에서 닿는 모든 파일이 CaptureMini·CaptureShell·dev-sample 캡처 경로를 가져오지 않는다', () => {
    const seen = new Set<string>()
    const queue = [path.join(SRC, 'app/intro/page.tsx')]
    while (queue.length) {
      const file = queue.pop() as string
      if (seen.has(file)) continue
      seen.add(file)
      const source = fs.readFileSync(file, 'utf8')
      for (const m of source.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)) {
        const next = resolveImport(file, m[1])
        if (next) queue.push(next)
      }
    }
    const reached = [...seen].map((f) => path.relative(SRC, f))
    expect(reached.length).toBeGreaterThan(10)
    expect(reached.filter((f) => /CaptureMini|CaptureShell|CaptureClientParts|CaptureScreens|dev-sample/.test(f))).toEqual([])
  })
})
