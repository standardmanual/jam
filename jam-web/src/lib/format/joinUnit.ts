/**
 * 숫자 글자에 단위를 붙이는 공용 규칙 (티켓 20261129_1941).
 *
 * 영문 단위 재화 «JAM»은 숫자와 한 칸 띄운다(«1,200 JAM»). «배»·«회»·«km/h»·«잼» 같은 단위는 붙여 쓴다(«2배»).
 * 서버·클라이언트 어디서든 쓰도록 의존 모듈이 없다.
 */

/** 숫자 뒤에 붙는 단위 글자. 영문 단위 «JAM»은 앞에 한 칸을 둔다. 단위가 없으면 빈 글자 */
export function unitSuffix(unit: string | null | undefined): string {
  if (!unit) return ''
  return unit === 'JAM' ? ` ${unit}` : unit
}

/** `{숫자}{단위}` — 단위가 «JAM»이면 «1,200 JAM», 그 밖은 «2배»처럼 붙인다 */
export function joinUnit(valueText: string | number, unit?: string | null): string {
  return `${valueText}${unitSuffix(unit)}`
}
