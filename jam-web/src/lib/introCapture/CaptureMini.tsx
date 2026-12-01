'use client'

import { useEffect } from 'react'

/**
 * /intro 캡처의 «미니 모드» 변환 (티켓 20261201_1850 C-7)
 *
 * 실제 서비스 화면을 그대로 그린 뒤 DOM을 바꿔 «서비스를 그대로 축약한» 스켈레톤형 화면으로 만든다. 서비스 화면 컴포넌트는 고치지 않는다.
 * 캡처 경로(`dev-sample/intro-capture/[screen]?mini=1`)에서만 쓰고, `/intro` 번들은 이 파일을 가져오지 않는다(시험이 import 그래프로 확인한다).
 *
 * 규칙
 * - 글자: 유지 목록(`MINI_KEEP_SELECTOR`) 안의 글자는 그대로 두고, 그 밖의 모든 글자는 같은 자리·폭의 회색 막대로 바꾼다
 *   (글자는 투명, 막대는 글자색의 `--mini-bar-alpha` 비율 배경). 막대는 글자를 `<span data-mini-bar>`로 감싸 그린다.
 * - 그림: 줄이는 것은 배지·아이템북 그림뿐이다. 경로 허용 목록(`MINI_BADGE_IMAGE_SELECTORS`)에 있는 그림만 `scale(0.7)`을 건다.
 *   미션 표지·홈 피드 카드 표지(`/images/today_cards/`·`/images/ops-inbox/`)·지도·아바타는 허용 목록에 없으므로 변환이 걸리지 않는다.
 *   «전체 그림에서 표지를 빼는» 방식이 아니라 «허용한 경로만 줄이는» 방식이라, 새 그림 경로가 생겨도 기본은 «줄이지 않음»이다.
 * - 지도(`[data-fake-map-ready]`) 안은 건드리지 않는다(지도 그림·마커).
 * - 화면이 바뀌거나 새 DOM이 생기면 다시 적용한다. 변환이 끝난 동안만 `<html data-mini-ready>`가 붙고, 캡처 스크립트는 이 표식 뒤에만 찍는다.
 */

/** 글자를 그대로 두는 요소: 로고·상단 바·탭·필터 칩·CTA 버튼·하단 탭바 */
export const MINI_KEEP_SELECTOR = "button, [role='tab'], h1, h2, header, nav, .jam-tabbar"
/** 버튼 안 글자를 그대로 두는 최대 길이(글자 수). CTA·필터 칩 같은 짧은 글자만 남기고, 목록 한 줄이 통째로 버튼인 행(친구 활동·카드 행 등)은 막대로 바꾼다 */
export const MINI_KEEP_BUTTON_MAX_TEXT = 14
/** 버튼이 아닌 유지 요소(상단 바·탭·제목·하단 탭바) */
const MINI_KEEP_NON_BUTTON_SELECTOR = "[role='tab'], h1, h2, header, nav, .jam-tabbar"
/** 변환하지 않는 영역: 스크립트·스타일, SVG, 지도 */
export const MINI_SKIP_SELECTOR = 'script, style, noscript, template, svg, [data-fake-map-ready]'
/** 줄이는 그림의 경로 허용 목록(next/image가 unoptimized라 src가 원본 경로 그대로다). 배지·아이템북 그림만이다 */
export const MINI_BADGE_IMAGE_SELECTORS = ['img[src*="/images/badges/"]', 'img[src*="/images/item_books/"]'] as const
/** 배지 그림 축소율 */
export const MINI_BADGE_SCALE = 0.7
/** 막대 농도(글자색 대비). 화면마다 다르게 두지 않고 전역 한 값이다 */
export const MINI_BAR_ALPHA = '18%'
/** 막대로 바꾼 글자가 이 길이 이하면(숫자·시간 등) 점처럼 작아지지 않게 최소 폭을 둔다 */
export const MINI_SHORT_TEXT_LENGTH = 2

const STYLE_ID = 'intro-capture-mini-style'
const BAR_COLOR = 'color-mix(in srgb, currentColor var(--mini-bar-alpha), transparent)'
const MINI_CSS = `
:root { --mini-bar-alpha: ${MINI_BAR_ALPHA}; }
[data-mini-bar] {
  -webkit-text-fill-color: transparent;
  text-shadow: none;
  text-decoration-color: transparent;
  background: linear-gradient(${BAR_COLOR}, ${BAR_COLOR}) 0 50% / 100% 0.7em no-repeat;
  -webkit-box-decoration-break: clone;
  box-decoration-break: clone;
}
[data-mini-bar][data-mini-short] { display: inline-block; min-width: 0.7em; }
`

/** 막대 스타일 한 벌을 문서에 한 번만 넣는다 */
export function injectMiniStyle(doc: Document): void {
  if (doc.getElementById(STYLE_ID)) return
  const style = doc.createElement('style')
  style.id = STYLE_ID
  style.textContent = MINI_CSS
  doc.head.appendChild(style)
}

/** 이 글자의 부모가 유지 목록 안인가. 버튼은 글자가 짧을 때만 유지하고, 긴 글자의 버튼(목록 행)은 막대로 바꾼다 */
function isKept(parent: Element): boolean {
  if (parent.closest(MINI_KEEP_NON_BUTTON_SELECTOR)) return true
  const button = parent.closest('button')
  return button !== null && (button.textContent ?? '').trim().length <= MINI_KEEP_BUTTON_MAX_TEXT
}

/** root 아래에 미니 변환을 적용한다. 이미 변환한 글자·그림은 건너뛰므로 여러 번 불러도 같은 결과다 */
export function applyMini(root: ParentNode): void {
  const doc = root instanceof Document ? root : (root as Node).ownerDocument
  if (!doc) return

  // 글자: 변환 도중 DOM이 바뀌므로 먼저 대상을 모은다
  const walker = doc.createTreeWalker(root as Node, 4 /* NodeFilter.SHOW_TEXT */)
  const targets: Text[] = []
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node as Text
    const parent = text.parentElement
    if (!parent || !text.nodeValue?.trim()) continue
    if (parent.closest('[data-mini-bar]') || parent.closest(MINI_SKIP_SELECTOR)) continue
    if (isKept(parent)) continue
    targets.push(text)
  }
  for (const text of targets) {
    const bar = doc.createElement('span')
    bar.setAttribute('data-mini-bar', '')
    if ((text.nodeValue ?? '').trim().length <= MINI_SHORT_TEXT_LENGTH) bar.setAttribute('data-mini-short', '')
    text.replaceWith(bar)
    bar.appendChild(text)
  }

  // 그림: 허용 목록의 경로만 줄인다
  const scaled = `scale(${MINI_BADGE_SCALE})`
  for (const img of (root as ParentNode).querySelectorAll<HTMLElement>(MINI_BADGE_IMAGE_SELECTORS.join(', '))) {
    if (img.hasAttribute('data-mini-scaled') || img.closest(MINI_SKIP_SELECTOR)) continue
    img.style.transform = img.style.transform ? `${img.style.transform} ${scaled}` : scaled
    img.setAttribute('data-mini-scaled', '')
  }
}

/**
 * 막대로 감싼 글자를 React가 지우거나 그 앞에 끼워 넣을 때 «자식이 아니다» 오류가 나지 않게 하는 보호.
 * React는 글자 노드가 원래 부모 안에 있다고 믿고 `parent.removeChild(text)`·`parent.insertBefore(x, text)`를 부르는데, 글자는 막대 안으로 옮겨졌다.
 * 이 경우 글자 대신 막대를 대상으로 바꿔 준다. 캡처 경로에서만 걸고 정리 함수로 되돌린다(서비스 코드는 이 보호를 쓰지 않는다).
 */
export function guardWrappedText(): () => void {
  const proto = Node.prototype
  const originalRemove = proto.removeChild
  const originalInsert = proto.insertBefore
  const bar = (parent: Node, child: Node | null): Node | null => {
    const holder = child?.parentNode
    return child && holder && holder !== parent && holder instanceof Element && holder.hasAttribute('data-mini-bar') && holder.parentNode === parent ? holder : null
  }
  proto.removeChild = function <T extends Node>(this: Node, child: T): T {
    const holder = bar(this, child)
    if (holder) {
      originalRemove.call(this, holder)
      return child
    }
    return originalRemove.call(this, child) as T
  }
  proto.insertBefore = function <T extends Node>(this: Node, node: T, ref: Node | null): T {
    return originalInsert.call(this, node, bar(this, ref) ?? ref) as T
  }
  return () => {
    proto.removeChild = originalRemove
    proto.insertBefore = originalInsert
  }
}

/** 첫 적용을 늦추는 시간(ms): 하이드레이션이 끝나기 전에 DOM을 바꾸면 불일치 오류가 나므로 화면이 정착한 뒤에 변환한다 */
export const MINI_FIRST_DELAY_MS = 300
/** DOM이 바뀐 뒤 다시 적용하기까지 모으는 시간(ms) */
export const MINI_REAPPLY_DELAY_MS = 60

/**
 * 변환을 시작한다. 처음 한 번 적용하고, 이후 DOM이 바뀔 때마다 다시 적용한다. 적용이 끝나 있는 동안만 `<html data-mini-ready>`가 붙는다.
 * 돌려주는 함수를 부르면 감시를 멈추고 표식을 지운다.
 */
export function startMini(doc: Document, firstDelayMs = MINI_FIRST_DELAY_MS): () => void {
  injectMiniStyle(doc)
  const unguard = guardWrappedText()
  const html = doc.documentElement
  let timer: ReturnType<typeof setTimeout> | null = null

  const run = () => {
    timer = null
    observer.disconnect()
    applyMini(doc)
    observer.takeRecords()
    observer.observe(doc.body, { childList: true, subtree: true, characterData: true })
    html.setAttribute('data-mini-ready', '')
  }
  const schedule = (ms: number) => {
    if (timer !== null) clearTimeout(timer)
    timer = setTimeout(run, ms)
  }
  const observer = new MutationObserver(() => {
    html.removeAttribute('data-mini-ready')
    schedule(MINI_REAPPLY_DELAY_MS)
  })

  schedule(firstDelayMs)
  return () => {
    if (timer !== null) clearTimeout(timer)
    observer.disconnect()
    unguard()
    html.removeAttribute('data-mini-ready')
  }
}

/** 캡처 경로 안에 놓으면 화면을 미니 모드로 바꾼다. 아무것도 그리지 않는다 */
export default function CaptureMini() {
  useEffect(() => startMini(document), [])
  return null
}
