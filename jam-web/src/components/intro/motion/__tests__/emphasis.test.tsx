/**
 * /intro 큰 글자 오렌지 강조 표식 (티켓 20261201_1851, C-9)
 * 실행: cd jam-web && npx vitest run src/components/intro/motion/__tests__/emphasis.test.tsx
 */
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Emphasis, EmphasisText, isEmphasisWellFormed, parseEmphasis } from '../emphasis'
import { TypeText } from '../TypeText'
import { WordSwap } from '../WordSwap'

const ORANGE = '<span class="text-point-text">'

describe('parseEmphasis', () => {
  it('표식을 떼고 강조 구간을 [시작, 끝) 음절 순번으로 돌려준다', () => {
    expect(parseEmphasis('{{오늘 획득한}} 배지')).toEqual({ text: '오늘 획득한 배지', emphasis: [[0, 6]] })
    expect(parseEmphasis('하나는 {{동기화}}로 {{그리고}}')).toEqual({
      text: '하나는 동기화로 그리고',
      emphasis: [
        [4, 7],
        [9, 12],
      ],
    })
  })
  it('표식이 없으면 평문 그대로이고 구간이 비어 있다', () => {
    expect(parseEmphasis('하던 대로')).toEqual({ text: '하던 대로', emphasis: [] })
  })
  it('짝이 틀린 문자열(닫힘 없음·열림 없음·중첩·빈 구간)은 시험이 틀렸다고 알리고, 파서는 표식을 떼고 평문으로 낸다', () => {
    for (const bad of ['{{열림만', '닫힘만}}', '{{가{{나}}다}}', '빈 {{}} 구간']) {
      expect(isEmphasisWellFormed(bad), bad).toBe(false)
      const { text, emphasis } = parseEmphasis(bad)
      expect(text, bad).not.toMatch(/[{}]/)
      expect(emphasis, bad).toEqual([])
    }
    expect(isEmphasisWellFormed('{{좋은}} 짝')).toBe(true)
    expect(isEmphasisWellFormed('표식 없음')).toBe(true)
  })
})

describe('Emphasis·EmphasisText', () => {
  it('칠하는 span은 text-point-text 클래스 하나뿐이다(굵기·크기·전환·인라인 스타일 없음)', () => {
    expect(renderToStaticMarkup(<Emphasis>획득</Emphasis>)).toBe(`${ORANGE}획득</span>`)
  })
  it('표식 구간만 오렌지이고 조사는 그대로이며 표식이 새지 않는다', () => {
    const html = renderToStaticMarkup(<EmphasisText text="오늘 {{획득}}한" />)
    expect(html).toBe(`<span>오늘 ${ORANGE}획득</span>한</span>`)
    expect(html).not.toMatch(/[{}]/)
  })
  it('표식이 없는 문구는 span 없이 평문 그대로 그려진다', () => {
    expect(renderToStaticMarkup(<EmphasisText text="하던 대로" />)).toBe('하던 대로')
  })
})

/** TypeText의 보이는 부분·숨은 부분 마크업을 뽑는다 */
function parts(html: string) {
  const m = html.match(/^<span aria-label="([^"]*)" class="whitespace-pre break-keep"><span aria-hidden="true">(.*?)<\/span><span aria-hidden="true" style="visibility:hidden">(.*)<\/span><\/span>$/)
  return m ? { label: m[1], shown: m[2], hidden: m[3] } : null
}

describe('TypeText 강조', () => {
  const text = '오늘 {{획득한}} 배지'
  it('aria-label은 표식을 뺀 전체 문장 한 번이다', () => {
    expect(renderToStaticMarkup(<TypeText text={text} elapsedMs={150} />)).toContain('aria-label="오늘 획득한 배지"')
  })
  it('구간 한가운데에서 끊겨도 앞 글자는 오렌지, 아직 안 찍힌 뒷 글자는 같은 구간 분할로 숨은 자리에 있다', () => {
    // 음절 순번: 오(0)늘(1) (2)획(3)득(4)한(5) (6)배(7)지(8). 경과 350ms → 4음절(오늘 획)까지 찍힌다
    const p = parts(renderToStaticMarkup(<TypeText text={text} elapsedMs={350} />))
    expect(p).not.toBeNull()
    expect(p?.shown).toBe(`오늘 ${ORANGE}획</span>`)
    expect(p?.hidden).toBe(`${ORANGE}득한</span> 배지`)
  })
  it('찍힌 부분이 모두 구간 밖이면 오렌지가 없고, 끝까지 찍히면 숨은 자리가 비어 있다', () => {
    expect(parts(renderToStaticMarkup(<TypeText text={text} elapsedMs={150} />))?.shown).toBe('오늘')
    const done = parts(renderToStaticMarkup(<TypeText text={text} elapsedMs={9999} />))
    expect(done?.shown).toBe(`오늘 ${ORANGE}획득한</span> 배지`)
    expect(done?.hidden).toBe('')
  })
  it('움직임 줄이기는 처음부터 전부 보이고 색도 그대로다', () => {
    expect(parts(renderToStaticMarkup(<TypeText text={text} elapsedMs={0} reduced />))?.shown).toBe(`오늘 ${ORANGE}획득한</span> 배지`)
  })
  it('표식이 없으면 기존과 같은 마크업이다(회귀 없음)', () => {
    const p = parts(renderToStaticMarkup(<TypeText text="하던 대로" elapsedMs={150} />))
    expect(p).toEqual({ label: '하던 대로', shown: '하던', hidden: ' 대로' })
  })
  it('표식을 떼도 글자 수·순서가 같다(타이밍 계산이 바뀌지 않는다)', () => {
    const a = renderToStaticMarkup(<TypeText text="{{푸드트럭}}이 떴다!" elapsedMs={9999} />)
    expect(a.replace(/<[^>]*>/g, '')).toBe('푸드트럭이 떴다!')
  })
})

describe('WordSwap 강조', () => {
  it('단어 하나 전체가 구간이면 들어오는 단어·나가는 단어 모두 오렌지다', () => {
    const words = ['{{하나}}', '{{둘}}']
    for (const elapsedMs of [0, 800]) {
      const html = renderToStaticMarkup(<WordSwap words={words} elapsedMs={elapsedMs} />)
      expect(html).toContain(`${ORANGE}하나</span>`)
      expect(html).toContain(`${ORANGE}둘</span>`)
      expect(html).not.toMatch(/[{}]/)
    }
  })
  it('문장 안 구간은 구간만 오렌지이고 안 보이는 단어 쪽도 같은 분할이다', () => {
    const words = ['완성하면 한정 {{아이템 배지}}', '가장 높은 등급이면 {{파트너 브랜드 혜택}}']
    const html = renderToStaticMarkup(<WordSwap words={words} elapsedMs={800} />)
    expect(html).toContain(`완성하면 한정 ${ORANGE}아이템 배지</span>`)
    expect(html).toContain(`가장 높은 등급이면 ${ORANGE}파트너 브랜드 혜택</span>`)
  })
  it('움직임 줄이기에서도 마지막 단어의 색이 같고 색 전환(transition: color)이 없다', () => {
    const html = renderToStaticMarkup(<WordSwap words={['{{하나}}', '{{둘}}']} elapsedMs={0} reduced />)
    expect(html).toContain(`${ORANGE}둘</span>`)
    expect(html).not.toMatch(/transition:[^"]*color/)
  })
})
