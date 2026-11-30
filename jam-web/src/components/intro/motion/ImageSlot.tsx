import type { ReactNode } from 'react'

/** 슬롯이 그림을 바꾸는 간격(ms) */
export const SLOT_SWAP_MS = 200

/** 경과 시간에 보이는 그림 번호. 움직임 줄이기에서는 마지막 그림에 고정한다 */
export function slotFrameIndex(count: number, elapsedMs: number, intervalMs: number, reduced: boolean): number {
  if (count <= 0) return 0
  if (reduced) return count - 1
  return Math.max(0, Math.floor(elapsedMs / intervalMs)) % count
}

interface ImageSlotProps {
  /** 돌아가며 보일 그림들(배지 그림·동기화 알약 등). 하나여도 된다 */
  frames: readonly ReactNode[]
  /** 슬롯이 시작된 뒤 지난 시간(ms) */
  elapsedMs: number
  /** 슬롯 높이(무대 px). 폭을 따로 안 주면 정사각이다 */
  size: number
  /** 알약처럼 가로로 긴 그림용 폭(무대 px) */
  width?: number
  intervalMs?: number
  reduced?: boolean
  /** 이 시간(ms)이 지나면 마지막 그림에서 멈춘다. 생략하면 계속 돈다 */
  settleAfterMs?: number
}

/** 문장 속 그림 슬롯(티켓 20261130_1518): 글자 높이쯤 되는 칸 안에서 약 0.2초마다 그림이 바뀐다 */
export function ImageSlot({ frames, elapsedMs, size, width, intervalMs = SLOT_SWAP_MS, reduced = false, settleAfterMs }: ImageSlotProps) {
  const settled = settleAfterMs !== undefined && elapsedMs >= settleAfterMs
  const index = settled ? frames.length - 1 : slotFrameIndex(frames.length, elapsedMs, intervalMs, reduced)
  return (
    <span
      aria-hidden="true"
      className="relative inline-flex shrink-0 items-center justify-center align-middle"
      style={{ width: width ?? size, height: size }}
    >
      {frames.map((frame, i) => (
        <span
          key={i}
          className="absolute inset-0 flex items-center justify-center"
          style={{ opacity: i === index ? 1 : 0 }}
        >
          {frame}
        </span>
      ))}
    </span>
  )
}
