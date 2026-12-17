import type { Claim, ClaimFilter, ListScenario } from '../model/types'
import { CLAIMS } from './mockClaims'

export const DEFAULT_DELAYS: Record<ClaimFilter, number> = {
  all: 300,
  new: 800,
  in_progress: 100,
}

export const LIST_ERROR_MESSAGE = 'Не удалось загрузить очередь обращений'

export interface BaggageServiceOptions {
  delays?: Partial<Record<ClaimFilter, number>>
  /**
   * Сценарий ответа для конкретного фильтра и номера попытки (1-based).
   * По умолчанию — обычная успешная выдача.
   */
  getScenario?: (filter: ClaimFilter, attempt: number) => ListScenario
}

export interface FetchClaimsOptions {
  signal?: AbortSignal
}

export interface BaggageService {
  fetchClaims: (
    filter: ClaimFilter,
    options?: FetchClaimsOptions,
  ) => Promise<Claim[]>
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason)
      return
    }

    const onAbort = () => {
      clearTimeout(timeoutId)
      reject(signal?.reason)
    }

    const timeoutId = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)

    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

function filterClaims(filter: ClaimFilter): Claim[] {
  if (filter === 'all') {
    return [...CLAIMS]
  }
  return CLAIMS.filter((claim) => claim.status === filter)
}

export function createBaggageService(
  options: BaggageServiceOptions = {},
): BaggageService {
  const delays = { ...DEFAULT_DELAYS, ...options.delays }
  const attempts = new Map<ClaimFilter, number>()

  return {
    async fetchClaims(filter, { signal } = {}) {
      await sleep(delays[filter], signal)

      // Отменённые запросы не считаются попыткой — сценарии воспроизводятся стабильно.
      const attempt = (attempts.get(filter) ?? 0) + 1
      attempts.set(filter, attempt)

      const scenario = options.getScenario?.(filter, attempt) ?? 'success'

      if (scenario === 'error') {
        throw new Error(LIST_ERROR_MESSAGE)
      }

      if (scenario === 'empty') {
        return []
      }

      return filterClaims(filter)
    },
  }
}

/** Сервис по умолчанию для UI. Сценарии demo задаются через URL. */
export function createDemoBaggageService(
  search = typeof window !== 'undefined' ? window.location.search : '',
): BaggageService {
  const params = new URLSearchParams(search)
  const scenario = params.get('scenario')

  if (scenario === 'empty') {
    return createBaggageService({
      getScenario: () => 'empty',
    })
  }

  if (scenario === 'error-once') {
    // Ошибка на первой попытке фильтра «Новые»; повтор или другой фильтр — успех.
    return createBaggageService({
      getScenario: (filter, attempt) =>
        filter === 'new' && attempt === 1 ? 'error' : 'success',
    })
  }

  return createBaggageService()
}
