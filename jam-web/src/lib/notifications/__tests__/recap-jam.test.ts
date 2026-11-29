/**
 * recordActivityRecap — JAM 조각 (티켓 20261129_1901)
 *
 * 고정하는 것:
 * - `jam`만 있는 조각은 비어 있는 조각으로 걸러지지 않는다(배지 없이 JAM만 쌓인 하루도 소식이 생긴다).
 * - `sumKeys`에 `jam`이 실려 DB가 하루 단위로 더한다. 키는 하루(KST) 결산 키다.
 * - 합계가 0이면 소식을 만들지 않는다. 결산 소식은 새 소식 점을 켜지 않는다.
 * 공용 DB는 부르지 않는다 — `createNotification`을 목으로 바꾼다.
 */
import { vi, beforeEach } from 'vitest'

const createNotificationMock = vi.hoisted(() => vi.fn())

vi.mock('../index', () => ({
  createNotification: (...args: unknown[]) => createNotificationMock(...args),
}))

import { recordActivityRecap } from '../recap'
import { bumpsBadgeFor } from '../types'

beforeEach(() => {
  createNotificationMock.mockReset()
  createNotificationMock.mockResolvedValue(undefined)
})

describe('recordActivityRecap — jam', () => {
  it('jam만 있는 조각은 걸러지지 않고 sumKeys에 jam이 실린다', async () => {
    await recordActivityRecap('u-1', { jam: 120 })

    expect(createNotificationMock).toHaveBeenCalledTimes(1)
    const arg = createNotificationMock.mock.calls[0][0] as Record<string, unknown>
    expect(arg.type).toBe('activity_recap')
    expect(arg.payload).toEqual({ jam: 120 })
    expect(arg.sumKeys).toEqual(['points', 'jam'])
    expect(String(arg.groupKey)).toMatch(/^activity_recap:\d{4}-\d{2}-\d{2}$/)
  })

  it('jam이 0이고 다른 보상도 없으면 소식을 만들지 않는다', async () => {
    await recordActivityRecap('u-1', { jam: 0 })
    await recordActivityRecap('u-1', { jam: 0, points: 0 })
    expect(createNotificationMock).not.toHaveBeenCalled()
  })

  it('결산 소식은 새 소식 점을 켜지 않는다', () => {
    expect(bumpsBadgeFor('activity_recap')).toBe(false)
  })
})
