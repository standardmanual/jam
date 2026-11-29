import { describe, it, expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { tPoint, pointify } from '../tPoint'
import { t } from '../index'

// 저장소에 jsdom·testing-library가 없어 서버 렌더 마크업으로 검사한다.
function paint(node: ReturnType<typeof tPoint> | ReturnType<typeof pointify>) {
  const html = renderToStaticMarkup(<p>{node}</p>)
  return {
    text: html.replace(/<[^>]+>/g, ''),
    pieces: Array.from(html.matchAll(/<span class="text-point-text"[^>]*>(.*?)<\/span>/g)).map((m) => m[1]),
  }
}

describe('tPoint', () => {
  it('«값 포인트» 조각만 point-text로 칠하고 조사는 밖에 둔다', () => {
    const r = paint(tPoint('{need} 포인트가 필요해요', { need: '1,200' }))
    expect(r.pieces).toEqual(['1,200 포인트'])
    expect(r.text).toBe('1,200 포인트가 필요해요')
  })

  it('부호를 오렌지 조각에 포함한다', () => {
    const r = paint(tPoint('+{points} 포인트', { points: '50' }))
    expect(r.pieces).toEqual(['+50 포인트'])
  })

  it('문장 중간 조각과 다른 변수는 앞뒤 글자를 그대로 둔다', () => {
    const r = paint(tPoint('배지 {count}개와 {points} 포인트를 획득했어요', { count: 2, points: '300' }))
    expect(r.pieces).toEqual(['300 포인트'])
    expect(r.text).toBe('배지 2개와 300 포인트를 획득했어요')
  })

  it('값 0도 그린다', () => {
    expect(paint(tPoint('{points} 포인트', { points: 0 })).pieces).toEqual(['0 포인트'])
  })

  it('변수가 없으면 원문을 유지하고 칠하지 않는다', () => {
    const r = paint(tPoint('{points} 포인트를 받았어요', { other: 1 }))
    expect(r.pieces).toEqual([])
    expect(r.text).toBe('{points} 포인트를 받았어요')
  })

  it('포인트 조각이 없는 템플릿은 t()와 같은 문자열을 돌려준다', () => {
    expect(tPoint('배지 {count}개를 받았어요', { count: 3 })).toBe(t('배지 {count}개를 받았어요', { count: 3 }))
    expect(tPoint('포인트로 열 수 있어요')).toBe('포인트로 열 수 있어요')
  })
})

describe('pointify', () => {
  it('«숫자 포인트» 조각만 point-text로 칠한다', () => {
    const r = paint(pointify('보상 20 포인트를 받았어요'))
    expect(r.pieces).toEqual(['20 포인트'])
    expect(r.text).toBe('보상 20 포인트를 받았어요')
  })

  it('부호(+, -, −)를 조각에 포함한다', () => {
    expect(paint(pointify('+50 포인트')).pieces).toEqual(['+50 포인트'])
    expect(paint(pointify('-30 포인트')).pieces).toEqual(['-30 포인트'])
    expect(paint(pointify('−300 포인트')).pieces).toEqual(['−300 포인트'])
  })

  it('천 단위 쉼표 숫자를 한 조각으로 본다', () => {
    const r = paint(pointify('1,200 포인트가 모였어요'))
    expect(r.pieces).toEqual(['1,200 포인트'])
    expect(r.text).toBe('1,200 포인트가 모였어요')
  })

  it('조각이 여러 개면 모두 칠하고 나머지 글자는 그대로 둔다', () => {
    const r = paint(pointify('100 포인트를 쓰고 +20 포인트를 받았어요'))
    expect(r.pieces).toEqual(['100 포인트', '+20 포인트'])
    expect(r.text).toBe('100 포인트를 쓰고 +20 포인트를 받았어요')
  })

  it('«숫자 JAM» 조각도 칠하고 조사는 밖에 둔다 (티켓 20261129_2118)', () => {
    const r = paint(pointify('60 포인트, 5 JAM을 획득했어요', { includeJam: true }))
    expect(r.pieces).toEqual(['60 포인트', '5 JAM'])
    expect(r.text).toBe('60 포인트, 5 JAM을 획득했어요')
    expect(paint(pointify('1,240 JAM을 획득했어요', { includeJam: true })).pieces).toEqual(['1,240 JAM'])
  })

  it('includeJam을 생략하면 JAM은 칠하지 않는다', () => {
    const r = paint(pointify('이번에 1,240 JAM을 받았어요'))
    expect(r.pieces).toEqual([])
    expect(pointify('이번에 1,240 JAM을 받았어요')).toBe('이번에 1,240 JAM을 받았어요')
    expect(paint(pointify('60 포인트, 5 JAM을 획득했어요')).pieces).toEqual(['60 포인트'])
  })

  it('숫자 없는 «JAM»은 칠하지 않는다', () => {
    const r = paint(pointify('JAM이 모자라요', { includeJam: true }))
    expect(r.pieces).toEqual([])
    expect(pointify('JAM이 모자라요', { includeJam: true })).toBe('JAM이 모자라요')
  })

  it('조각이 없으면 같은 문자열을 돌려준다', () => {
    expect(pointify('포인트로 열 수 있어요')).toBe('포인트로 열 수 있어요')
    expect(pointify('배지 3개를 받았어요')).toBe('배지 3개를 받았어요')
  })
})
