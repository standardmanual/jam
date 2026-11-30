/**
 * 조작 장치 포인터 이벤트 전파 차단 (티켓 20261130_1518 재작업)
 * 실행: cd jam-web && npx vitest run src/components/intro/player/__tests__/ControlsOverlay.test.tsx
 */
import { isValidElement, type ReactElement, type ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import ControlsOverlay from '../ControlsOverlay'

type Props = { onPointerDown?: (e: unknown) => void; onPointerUp?: (e: unknown) => void; children?: ReactNode }

/** 요소 트리에서 onPointerDown을 가진 첫 요소를 찾는다 */
function findPointerHost(node: ReactNode): Props | null {
  if (!isValidElement(node)) return null
  const props = (node as ReactElement<Props>).props
  if (props.onPointerDown) return props
  const children = Array.isArray(props.children) ? props.children : [props.children]
  for (const child of children) {
    const found = findPointerHost(child)
    if (found) return found
  }
  return null
}

describe('ControlsOverlay', () => {
  it('조작 장치를 누르는 포인터 이벤트는 무대 핸들러로 올라가지 않는다', () => {
    const tree = ControlsOverlay({
      visible: true,
      playing: true,
      onTogglePlay: () => {},
      chapters: [],
      onChapter: () => {},
      positionLabel: '오픈 · 1/2',
      positionVisible: false,
      reduced: true,
    })
    const host = findPointerHost(tree)
    expect(host).not.toBeNull()
    for (const handler of [host!.onPointerDown, host!.onPointerUp]) {
      const stopPropagation = vi.fn()
      handler!({ stopPropagation })
      expect(stopPropagation).toHaveBeenCalledTimes(1)
    }
  })
})
