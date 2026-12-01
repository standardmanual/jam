import { Fragment, type ReactNode } from 'react'

/**
 * /intro 큰 글자의 강조 구간(티켓 20261201_1851, C-9).
 * 문구 데이터(`ko.ts`)는 강조할 구간을 `{{…}}`로 감싸 적고, 이 파일이 표식을 떼어 화면에 칠한다.
 * 표식 정규식·span 클래스는 이 파일에만 둔다 — 장면마다 흩지 않는다.
 * 구간 좌표는 TypeText가 쓰는 음절 단위(NFC로 정규화한 뒤 `Array.from`)와 같다.
 */

const OPEN = '{{'
const CLOSE = '}}'

export interface ParsedEmphasis {
  /** 표식을 뗀 평문. 화면 글자·aria-label이 모두 이 값이다 */
  text: string
  /** 강조 구간 [시작, 끝) — `text`를 음절로 나눈 순번이다. 겹치지 않고 오름차순이다 */
  emphasis: [number, number][]
}

interface Scanned extends ParsedEmphasis {
  /** 표식 짝이 맞았는가(`{{`만 있고 `}}`가 없음, 중첩, 빈 구간은 틀린 것) */
  ok: boolean
}

function scan(raw: string): Scanned {
  const src = raw.normalize('NFC')
  const chars: string[] = []
  const emphasis: [number, number][] = []
  let start = -1
  let ok = true
  let i = 0
  while (i < src.length) {
    if (src.startsWith(OPEN, i)) {
      if (start >= 0) ok = false
      else start = chars.length
      i += OPEN.length
    } else if (src.startsWith(CLOSE, i)) {
      if (start < 0 || chars.length === start) ok = false
      else emphasis.push([start, chars.length])
      start = -1
      i += CLOSE.length
    } else {
      const cp = String.fromCodePoint(src.codePointAt(i) as number)
      chars.push(cp)
      i += cp.length
    }
  }
  if (start >= 0) ok = false
  return { text: chars.join(''), emphasis: ok ? emphasis : [], ok }
}

/**
 * `{{…}}` 표식을 나눠 `{ text, emphasis }`를 돌려준다. 표식이 없으면 구간이 비어 있다.
 * 짝이 틀린 문자열은 화면에 표식이 새지 않게 표식만 뗀 평문으로 내고 구간은 비운다.
 */
export function parseEmphasis(raw: string): ParsedEmphasis {
  const { text, emphasis } = scan(raw)
  return { text, emphasis }
}

/** 표식 짝이 맞는가. 시험이 모든 `intro.*` 문구에 쓴다 */
export function isEmphasisWellFormed(raw: string): boolean {
  return scan(raw).ok
}

/** 칠하는 span. 색(`--point-text`)만 정하고 굵기·크기·밑줄·배경은 정하지 않는다. 색 전환도 없다 */
export function Emphasis({ children }: { children: ReactNode }) {
  return <span className="text-point-text">{children}</span>
}

/**
 * 음절 배열의 [from, to) 구간을 강조 구간에 따라 나눠 그린다. 강조가 없으면 문자열 하나다(기존 마크업 그대로).
 * TypeText가 찍힌 부분·아직 안 찍힌 부분을 각각 이 함수로 그린다.
 */
export function renderRuns(syllables: readonly string[], emphasis: readonly (readonly [number, number])[], from: number, to: number): ReactNode {
  if (emphasis.length === 0) return syllables.slice(from, to).join('')
  const isEmph = (k: number) => emphasis.some(([s, e]) => k >= s && k < e)
  const out: ReactNode[] = []
  let k = from
  while (k < to) {
    const on = isEmph(k)
    let end = k
    while (end < to && isEmph(end) === on) end++
    const chunk = syllables.slice(k, end).join('')
    out.push(on ? <Emphasis key={k}>{chunk}</Emphasis> : <Fragment key={k}>{chunk}</Fragment>)
    k = end
  }
  return out
}

/**
 * 강조 구간이 있는 정적 글자. 표식이 없으면 평문 그대로다.
 * 큰 글자 상자(`BIG_CLASS`)가 세로 flex라 구간마다 자식이 따로 놓이면 줄이 갈라지므로, 구간이 있으면 span 하나로 묶어 한 줄 글자로 낸다.
 */
export function EmphasisText({ text }: { text: string }) {
  const { text: plain, emphasis } = parseEmphasis(text)
  const syllables = Array.from(plain)
  if (emphasis.length === 0) return <>{plain}</>
  return <span>{renderRuns(syllables, emphasis, 0, syllables.length)}</span>
}
