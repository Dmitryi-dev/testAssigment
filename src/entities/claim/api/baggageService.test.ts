import { afterEach, describe, expect, it, vi } from 'vitest'
import { createBaggageService } from './baggageService'

afterEach(() => {
  vi.useRealTimers()
})

describe('baggageService', () => {
  it('возвращает «Новые» через 800 мс и «В работе» через 100 мс; при старте in_progress через 50 мс он завершается раньше', async () => {
    vi.useFakeTimers()
    const service = createBaggageService()

    const newPromise = service.fetchClaims('new')
    await vi.advanceTimersByTimeAsync(50)
    const inProgressPromise = service.fetchClaims('in_progress')

    await vi.advanceTimersByTimeAsync(100)
    const inProgress = await inProgressPromise
    expect(inProgress.map((claim) => claim.id)).toEqual(['BAG-102', 'BAG-103'])

    await vi.advanceTimersByTimeAsync(700)
    const neu = await newPromise
    expect(neu.map((claim) => claim.id)).toEqual(['BAG-101'])
  })

  it('отмена по сигналу снимает таймер и не засчитывается как попытка', async () => {
    vi.useFakeTimers()
    const service = createBaggageService({
      getScenario: (_filter, attempt) => (attempt === 1 ? 'error' : 'success'),
    })

    const controller = new AbortController()
    const aborted = service.fetchClaims('new', { signal: controller.signal })
    const abortedResult = aborted.catch((err: unknown) => err)

    controller.abort()
    expect(await abortedResult).toMatchObject({ name: 'AbortError' })
    expect(vi.getTimerCount()).toBe(0)

    const next = service.fetchClaims('new')
    const nextResult = next.catch((err: unknown) => err)
    await vi.advanceTimersByTimeAsync(800)
    expect(await nextResult).toEqual(new Error('Не удалось загрузить очередь обращений'))
  })
})
