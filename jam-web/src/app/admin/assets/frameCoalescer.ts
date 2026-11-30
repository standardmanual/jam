/**
 * 프레임 병합기 (티켓 20261130_1736)
 *
 * 슬라이더를 끄는 동안 `input` 이벤트가 프레임보다 자주 오면 이벤트마다 상태 갱신과 그리기가 돈다.
 * `schedule`로 쌓은 값 가운데 마지막 것만 다음 프레임에 한 번 반영하고, `flush`는 기다리지 않고 지금 반영한다
 * (손을 놓을 때 마지막 값이 사라지지 않게 한다). 렌더 환경과 무관한 순수 로직이라 시험으로 고정한다.
 */
export interface FrameScheduler {
  request: (cb: () => void) => number
  cancel: (id: number) => void
}

export interface FrameCoalescer<A extends unknown[]> {
  /** 반영할 함수를 바꾼다(렌더마다 최신 함수를 쓰기 위한 것). 쌓인 값은 유지한다. */
  setRun: (run: (...args: A) => void) => void
  /** 인자를 쌓는다. 같은 프레임에 여러 번 부르면 마지막 인자만 반영된다. */
  schedule: (...args: A) => void
  /** 쌓인 인자가 있으면 기다리지 않고 지금 반영한다. 없으면 아무것도 하지 않는다. */
  flush: () => void
}

export function createFrameCoalescer<A extends unknown[]>(
  initialRun: (...args: A) => void,
  scheduler: FrameScheduler
): FrameCoalescer<A> {
  let run = initialRun
  let pending: A | null = null
  let frameId: number | null = null

  const drain = () => {
    const args = pending
    pending = null
    if (args) run(...args)
  }

  return {
    setRun(next) {
      run = next
    },
    schedule(...args) {
      pending = args
      if (frameId !== null) return
      frameId = scheduler.request(() => {
        frameId = null
        drain()
      })
    },
    flush() {
      if (frameId !== null) {
        scheduler.cancel(frameId)
        frameId = null
      }
      drain()
    },
  }
}

export const BROWSER_FRAME_SCHEDULER: FrameScheduler = {
  request: (cb) => requestAnimationFrame(() => cb()),
  cancel: (id) => cancelAnimationFrame(id),
}
