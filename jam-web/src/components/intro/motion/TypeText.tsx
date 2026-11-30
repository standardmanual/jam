/** 한 음절을 찍는 간격(ms) */
export const TYPE_SYLLABLE_MS = 100

/** 글자를 음절 단위로 나눈다. 완성형 음절은 한 글자라 자모 조합 단계가 따로 생기지 않는다 */
export function splitSyllables(text: string): string[] {
  return Array.from(text.normalize('NFC'))
}

/** 경과 시간에 보여 줄 음절 수. 움직임 줄이기에서는 처음부터 전부 보인다 */
export function visibleSyllableCount(total: number, elapsedMs: number, perSyllableMs: number, reduced: boolean): number {
  if (reduced) return total
  if (elapsedMs <= 0) return 0
  return Math.min(total, Math.floor(elapsedMs / perSyllableMs) + 1)
}

interface TypeTextProps {
  text: string
  /** 타자가 시작된 뒤 지난 시간(ms). 0 이하면 아직 아무것도 찍히지 않았다 */
  elapsedMs: number
  perSyllableMs?: number
  reduced?: boolean
}

/**
 * 음절 단위 타자(티켓 20261130_1518). 아직 안 찍힌 글자도 자리는 차지해(보이지 않게) 줄 위치가 흔들리지 않는다.
 * 스크린리더는 전체 문장을 한 번에 읽는다.
 */
export function TypeText({ text, elapsedMs, perSyllableMs = TYPE_SYLLABLE_MS, reduced = false }: TypeTextProps) {
  const syllables = splitSyllables(text)
  const shown = visibleSyllableCount(syllables.length, elapsedMs, perSyllableMs, reduced)
  return (
    <span aria-label={text} className="whitespace-pre break-keep">
      <span aria-hidden="true">{syllables.slice(0, shown).join('')}</span>
      <span aria-hidden="true" style={{ visibility: 'hidden' }}>
        {syllables.slice(shown).join('')}
      </span>
    </span>
  )
}
