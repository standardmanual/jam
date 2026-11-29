import { describe, expect, it } from 'vitest'
import { joinUnit, unitSuffix } from './joinUnit'

describe('unitSuffix', () => {
  it('영문 단위 JAM은 앞에 한 칸을 둔다', () => {
    expect(unitSuffix('JAM')).toBe(' JAM')
  })

  it('JAM이 아닌 단위는 그대로 붙인다', () => {
    expect(unitSuffix('배')).toBe('배')
    expect(unitSuffix('km/h')).toBe('km/h')
    expect(unitSuffix('잼')).toBe('잼')
  })

  it('단위가 없으면 빈 글자다', () => {
    expect(unitSuffix(undefined)).toBe('')
    expect(unitSuffix(null)).toBe('')
    expect(unitSuffix('')).toBe('')
  })
})

describe('joinUnit', () => {
  it('JAM은 숫자와 한 칸 띄운다', () => {
    expect(joinUnit(1200, 'JAM')).toBe('1200 JAM')
    expect(joinUnit('1,200', 'JAM')).toBe('1,200 JAM')
  })

  it('배·km/h·잼은 붙여 쓴다', () => {
    expect(joinUnit(2, '배')).toBe('2배')
    expect(joinUnit(30, 'km/h')).toBe('30km/h')
    expect(joinUnit(5, '잼')).toBe('5잼')
  })

  it('단위가 없으면 숫자만 쓴다', () => {
    expect(joinUnit(7)).toBe('7')
    expect(joinUnit(7, null)).toBe('7')
  })
})
