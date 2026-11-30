/**
 * 프레임 병합기 (티켓 20261130_1736)
 *
 * 고정하는 것: 같은 프레임의 여러 호출은 마지막 값 한 번만 반영된다 · flush는 기다리지 않고 마지막 값을 바로 반영하고
 * 이미 걸린 프레임 호출을 취소한다 · 쌓인 값이 없으면 flush는 아무것도 하지 않는다.
 *
 * 실행: cd jam-web && npx vitest run src/app/admin/assets/__tests__/frameCoalescer.test.ts
 */
import { describe, expect, it, vi } from 'vitest'
import { createFrameCoalescer, type FrameScheduler } from '../frameCoalescer'

function fakeScheduler() {
  const queue = new Map<number, () => void>()
  let nextId = 1
  const scheduler: FrameScheduler = {
    request: (cb) => {
      const id = nextId++
      queue.set(id, cb)
      return id
    },
    cancel: (id) => {
      queue.delete(id)
    },
  }
  const tick = () => {
    const callbacks = [...queue.values()]
    queue.clear()
    callbacks.forEach((cb) => cb())
  }
  return { scheduler, tick, pendingFrames: () => queue.size }
}

describe('createFrameCoalescer', () => {
  it('같은 프레임에 여러 번 쌓아도 마지막 값 한 번만 반영한다', () => {
    const { scheduler, tick, pendingFrames } = fakeScheduler()
    const run = vi.fn()
    const c = createFrameCoalescer<[number, boolean]>(run, scheduler)
    c.schedule(1, false)
    c.schedule(2, false)
    c.schedule(3, false)
    expect(run).not.toHaveBeenCalled()
    expect(pendingFrames()).toBe(1)
    tick()
    expect(run).toHaveBeenCalledTimes(1)
    expect(run).toHaveBeenLastCalledWith(3, false)
  })

  it('프레임이 지난 뒤 쌓은 값은 다음 프레임에 다시 반영한다', () => {
    const { scheduler, tick } = fakeScheduler()
    const run = vi.fn()
    const c = createFrameCoalescer<[number]>(run, scheduler)
    c.schedule(1)
    tick()
    c.schedule(2)
    tick()
    expect(run.mock.calls).toEqual([[1], [2]])
  })

  it('flush는 기다리지 않고 마지막 값을 바로 반영하며 걸린 프레임을 취소한다', () => {
    const { scheduler, tick, pendingFrames } = fakeScheduler()
    const run = vi.fn()
    const c = createFrameCoalescer<[number]>(run, scheduler)
    c.schedule(10)
    c.schedule(20)
    c.flush()
    expect(run).toHaveBeenCalledTimes(1)
    expect(run).toHaveBeenLastCalledWith(20)
    expect(pendingFrames()).toBe(0)
    tick()
    expect(run).toHaveBeenCalledTimes(1)
  })

  it('쌓인 값이 없으면 flush는 아무것도 하지 않는다', () => {
    const { scheduler } = fakeScheduler()
    const run = vi.fn()
    const c = createFrameCoalescer<[number]>(run, scheduler)
    c.flush()
    expect(run).not.toHaveBeenCalled()
    c.schedule(1)
    c.flush()
    c.flush()
    expect(run).toHaveBeenCalledTimes(1)
  })

  it('setRun으로 바꾼 함수가 쌓인 값을 받는다(렌더마다 최신 핸들러를 쓰기 위함)', () => {
    const { scheduler, tick } = fakeScheduler()
    const first = vi.fn()
    const second = vi.fn()
    const c = createFrameCoalescer<[number]>(first, scheduler)
    c.schedule(1)
    c.setRun(second)
    tick()
    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledWith(1)
  })

  it('첫 변경은 바로 반영하고 이어지는 값만 묶은 뒤 손을 놓으면 마지막 값을 반영한다(슬라이더 사용 순서)', () => {
    const { scheduler } = fakeScheduler()
    const run = vi.fn()
    const c = createFrameCoalescer<[number, boolean]>(run, scheduler)
    c.schedule(5, true)
    c.flush()
    c.schedule(6, false)
    c.schedule(7, false)
    c.schedule(8, false)
    c.flush()
    expect(run.mock.calls).toEqual([
      [5, true],
      [8, false],
    ])
  })
})
