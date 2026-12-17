import { useCallback, useEffect, useState } from 'react'
import type { BaggageService, Claim, ClaimFilter } from '@/entities/claim'

export interface ClaimsQueueState {
  filter: ClaimFilter
  claims: Claim[]
  selectedId: string | null
  selectedClaim: Claim | null
  isLoading: boolean
  error: string | null
  setFilter: (filter: ClaimFilter) => void
  selectClaim: (id: string) => void
  clearSelection: () => void
  retry: () => void
}

/**
 * Защита от устаревших ответов: каждый запрос живёт в эффекте со своим AbortController.
 * Смена фильтра, повтор или размонтирование отменяют предыдущий запрос в cleanup,
 * и применяется только ответ (успех или ошибка) с неотменённым сигналом —
 * даже если сервис сигнал игнорирует и всё-таки ответит.
 * Во время загрузки список и детали скрыты (не показываем данные прошлого запроса),
 * но id выбранной записи сохраняется и восстанавливается, если она есть в новом ответе.
 * При ошибке последнего запроса список и выбор очищаются.
 */
export function useClaimsQueue(service: BaggageService): ClaimsQueueState {
  const [filter, setFilterState] = useState<ClaimFilter>('all')
  const [attempt, setAttempt] = useState(0)
  const [claims, setClaims] = useState<Claim[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller

    service.fetchClaims(filter, { signal }).then(
      (result) => {
        if (signal.aborted) {
          return
        }
        setClaims(result)
        setSelectedId((prev) =>
          prev && result.some((claim) => claim.id === prev) ? prev : null,
        )
        setIsLoading(false)
      },
      (err: unknown) => {
        if (signal.aborted) {
          return
        }
        setClaims([])
        setSelectedId(null)
        setError(
          err instanceof Error ? err.message : 'Неизвестная ошибка загрузки',
        )
        setIsLoading(false)
      },
    )

    return () => controller.abort()
  }, [service, filter, attempt])

  const startLoading = useCallback(() => {
    setIsLoading(true)
    setError(null)
  }, [])

  const setFilter = useCallback(
    (next: ClaimFilter) => {
      if (next === filter) {
        return
      }
      startLoading()
      setFilterState(next)
    },
    [filter, startLoading],
  )

  const retry = useCallback(() => {
    startLoading()
    setAttempt((n) => n + 1)
  }, [startLoading])

  const selectClaim = useCallback((id: string) => {
    setSelectedId((prev) => (prev === id ? null : id))
  }, [])

  const clearSelection = useCallback(() => {
    setSelectedId(null)
  }, [])

  const selectedClaim =
    isLoading || error
      ? null
      : (claims.find((claim) => claim.id === selectedId) ?? null)

  return {
    filter,
    claims,
    selectedId,
    selectedClaim,
    isLoading,
    error,
    setFilter,
    selectClaim,
    clearSelection,
    retry,
  }
}
