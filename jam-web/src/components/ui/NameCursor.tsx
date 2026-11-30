import type { CSSProperties } from 'react'

export type NameCursorTone = 'blue' | 'purple' | 'yellow' | 'green' | 'red'

export interface NameCursorProps {
  /** 이름표 면 색. JAM 강조색 5가지에 하나씩 대응한다 */
  tone: NameCursorTone
  /** 이름. 길어지면 캡슐이 한 줄로 늘어난다(줄바꿈 없음) */
  name: string
  className?: string
  style?: CSSProperties
}

const TONE_COLOR: Record<NameCursorTone, string> = {
  blue: 'var(--jam-blue)',
  purple: 'var(--jam-purple)',
  yellow: 'var(--jam-yellow)',
  green: 'var(--jam-green)',
  red: 'var(--jam-red)',
}

/**
 * NameCursor — 다른 사용자를 나타내는 이름표 커서 (티켓 20261130_1728, 2026-11-30 사용자 승인).
 *
 * 화살표 모양 커서와 이름 캡슐로 이뤄진 표시 전용 부품이다. 눌리지 않고 포커스도 받지 않으며 보조기술에서는 숨긴다(`aria-hidden`).
 * 면은 JAM 강조색 단색이고 글자는 `--base-neutral-900`이다(다섯 색 모두 대비 5.4:1 이상, 계산값). 그림자·글로우·그라디언트는 쓰지 않는다.
 * 움직임(위치 이동)은 이 부품이 맡지 않는다 — 놓는 쪽 래퍼가 translate로 옮긴다.
 *
 * @summary 화살표와 이름 캡슐로 다른 사용자의 위치를 가리키는 표시 전용 이름표다. 서비스 소개 페이지(`/intro`)에서 쓴다.
 */
export function NameCursor({ tone, name, className = '', style = {} }: NameCursorProps) {
  const fill = TONE_COLOR[tone]
  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-start pointer-events-none select-none ${className}`.trim()}
      style={style}
    >
      <svg width="18" height="22" viewBox="0 0 18 22" className="block shrink-0">
        <path d="M1 1 L1 18 L5.5 13.8 L9 21 L12 19.6 L8.6 12.6 L15 12.2 Z" fill={fill} />
      </svg>
      <span
        className="ml-0.5 mt-3.5 whitespace-nowrap rounded-full px-3 py-1 text-base font-bold leading-tight"
        style={{ background: fill, color: 'var(--base-neutral-900)' }}
      >
        {name}
      </span>
    </span>
  )
}
