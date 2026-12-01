import { EASE_OUT, INTRO_BLUR_ENABLED } from '../introConfig'
import { EmphasisText } from './emphasis'

/** 단어 하나가 다음 단어로 바뀌는 간격(ms) */
export const WORD_SWAP_MS = 800
const SWAP_FADE_MS = 300

/** 경과 시간에 보이는 단어 번호. 시작 전은 -1, 끝 단어는 그대로 남는다 */
export function activeWordIndex(count: number, elapsedMs: number, intervalMs: number): number {
  if (count <= 0 || elapsedMs < 0) return -1
  return Math.min(count - 1, Math.floor(elapsedMs / intervalMs))
}

interface WordSwapProps {
  words: readonly string[]
  /** 교체가 시작된 뒤 지난 시간(ms). 0 미만이면 아직 아무 단어도 안 보인다 */
  elapsedMs: number
  intervalMs?: number
  reduced?: boolean
}

/**
 * 기준 단어는 두고 뒤 단어만 바꾼다(티켓 20261130_1518). 단어를 한 칸에 겹쳐 놓아 가장 긴 단어가 폭을 정하므로 앞 글자가 흔들리지 않는다.
 * 단어 안 `{{…}}` 강조 구간은 들어오는 단어·나가는 단어 모두 오렌지를 유지한다(색 전환 없음).
 * 바뀔 때 opacity와 blur(`INTRO_BLUR_ENABLED`일 때)만 쓴다. 움직임 줄이기에서는 마지막 단어가 바로 보인다.
 */
export function WordSwap({ words, elapsedMs, intervalMs = WORD_SWAP_MS, reduced = false }: WordSwapProps) {
  const active = reduced ? words.length - 1 : activeWordIndex(words.length, elapsedMs, intervalMs)
  const blur = INTRO_BLUR_ENABLED && !reduced
  const transition = reduced ? 'none' : `opacity ${SWAP_FADE_MS}ms ${EASE_OUT}, filter ${SWAP_FADE_MS}ms ${EASE_OUT}`
  return (
    <span className="inline-grid align-baseline">
      {words.map((word, i) => {
        const on = i === active
        return (
          <span
            key={word}
            aria-hidden={on ? undefined : 'true'}
            className="whitespace-nowrap break-keep"
            style={{
              gridArea: '1 / 1',
              opacity: on ? 1 : 0,
              filter: blur ? (on ? 'blur(0px)' : 'blur(6px)') : undefined,
              transition,
            }}
          >
            <EmphasisText text={word} />
          </span>
        )
      })}
    </span>
  )
}
