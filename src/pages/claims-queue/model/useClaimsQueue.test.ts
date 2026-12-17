import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import type { BaggageService, Claim } from '@/entities/claim'
import { useClaimsQueue } from './useClaimsQueue'

function createDeferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

afterEach(() => {
  cleanup()
})

describe('useClaimsQueue', () => {
  it('принимает только последний успех при обратном порядке ответов', async () => {
    const all = createDeferred<Claim[]>()
    const neu = createDeferred<Claim[]>()
    const inProgress = createDeferred<Claim[]>()
    const queue = [all, neu, inProgress]
    let call = 0

    const service: BaggageService = {
      fetchClaims: async () => {
        const deferred = queue[call]
        call += 1
        return deferred.promise
      },
    }

    const { result } = renderHook(() => useClaimsQueue(service))

    await waitFor(() => expect(call).toBe(1))

    act(() => {
      result.current.setFilter('new')
    })
    await waitFor(() => expect(call).toBe(2))

    act(() => {
      result.current.setFilter('in_progress')
    })
    await waitFor(() => expect(call).toBe(3))

    await act(async () => {
      inProgress.resolve([
        {
          id: 'BAG-102',
          subject: 'Уточнить адрес доставки найденного багажа',
          status: 'in_progress',
        },
        {
          id: 'BAG-103',
          subject: 'Проверить обращение о повреждении чемодана',
          status: 'in_progress',
        },
      ])
    })

    await waitFor(() => {
      expect(result.current.claims.map((claim) => claim.id)).toEqual([
        'BAG-102',
        'BAG-103',
      ])
      expect(result.current.isLoading).toBe(false)
    })

    await act(async () => {
      neu.resolve([
        {
          id: 'BAG-101',
          subject: 'Чемодан не выдан после прилёта',
          status: 'new',
        },
      ])
    })

    expect(result.current.claims.map((claim) => claim.id)).toEqual([
      'BAG-102',
      'BAG-103',
    ])
    expect(result.current.error).toBeNull()
  })

  it('игнорирует запоздавшую ошибку после успешного последнего ответа', async () => {
    const first = createDeferred<Claim[]>()
    const second = createDeferred<Claim[]>()
    let call = 0

    const service: BaggageService = {
      fetchClaims: async () => {
        call += 1
        return call === 1 ? first.promise : second.promise
      },
    }

    const { result } = renderHook(() => useClaimsQueue(service))
    await waitFor(() => expect(call).toBe(1))

    act(() => {
      result.current.setFilter('new')
    })
    await waitFor(() => expect(call).toBe(2))

    await act(async () => {
      second.resolve([
        {
          id: 'BAG-101',
          subject: 'Чемодан не выдан после прилёта',
          status: 'new',
        },
      ])
    })

    await waitFor(() => {
      expect(result.current.claims).toHaveLength(1)
      expect(result.current.error).toBeNull()
    })

    await act(async () => {
      first.reject(new Error('устаревшая ошибка'))
    })

    expect(result.current.error).toBeNull()
    expect(result.current.claims[0]?.id).toBe('BAG-101')
  })

  it('отменяет предыдущий запрос при смене фильтра и текущий — при размонтировании', async () => {
    const signals: AbortSignal[] = []
    const service: BaggageService = {
      fetchClaims: (_filter, options) => {
        signals.push(options!.signal!)
        return new Promise<Claim[]>(() => {})
      },
    }

    const { result, unmount } = renderHook(() => useClaimsQueue(service))
    await waitFor(() => expect(signals).toHaveLength(1))

    act(() => {
      result.current.setFilter('new')
    })
    await waitFor(() => expect(signals).toHaveLength(2))

    expect(signals[0].aborted).toBe(true)
    expect(signals[1].aborted).toBe(false)

    unmount()
    expect(signals[1].aborted).toBe(true)
  })
})
