import { useEffect, useRef } from 'react'
import type { BaggageService } from '@/entities/claim'
import { FilterTabs, filterTabId } from '@/features/filter-claims'
import { glass, motion } from '@/shared/styles'
import { AnimatedHeight } from '@/shared/ui'
import { ClaimDetails } from '@/widgets/claim-details'
import { ClaimsList } from '@/widgets/claims-list'
import { pluralizeClaims } from '../lib/pluralizeClaims'
import { useClaimsQueue } from '../model/useClaimsQueue'
import styles from './ClaimsQueuePage.module.css'

const LIST_PANEL_ID = 'claims-panel'

interface ClaimsQueuePageProps {
  service: BaggageService
}

export function ClaimsQueuePage({ service }: ClaimsQueuePageProps) {
  const {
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
  } = useClaimsQueue(service)

  const listHeadingRef = useRef<HTMLHeadingElement>(null)
  const detailsRef = useRef<HTMLElement>(null)
  const scrollToDetailsRef = useRef(false)
  const hasSelection = selectedClaim !== null

  useEffect(() => {
    if (!hasSelection) {
      return
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        clearSelection()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [hasSelection, clearSelection])

  useEffect(() => {
    if (!scrollToDetailsRef.current) {
      return
    }
    scrollToDetailsRef.current = false

    if (selectedId && window.matchMedia?.('(max-width: 800px)').matches) {
      detailsRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
    }
  }, [selectedId])

  const handleSelect = (id: string) => {
    scrollToDetailsRef.current = id !== selectedId
    selectClaim(id)
  }

  const handleRetry = () => {
    listHeadingRef.current?.focus()
    retry()
  }

  const showCount = !isLoading && !error

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1>Очередь обращений по багажу</h1>
        <p className={styles.lede}>
          Выберите обращение, чтобы посмотреть детали. Повторное нажатие на
          карточку или Esc закрывает детали.
        </p>
      </header>

      <FilterTabs value={filter} onChange={setFilter} panelId={LIST_PANEL_ID} />

      <div className={styles.layout}>
        <section
          id={LIST_PANEL_ID}
          role="tabpanel"
          aria-labelledby={filterTabId(filter)}
          className={`${styles.listPanel} ${glass.surface}`}
        >
          <div className={styles.panelHeader}>
            <h2 ref={listHeadingRef} tabIndex={-1}>
              Список
            </h2>
            {showCount ? (
              <span key={claims.length} className={`${styles.count} ${motion.fadeIn}`}>
                {pluralizeClaims(claims.length)}
              </span>
            ) : null}
          </div>

          <AnimatedHeight>
            <div aria-live="polite" aria-busy={isLoading}>
              {error ? (
                <div
                  key="error"
                  className={`${styles.error} ${motion.fadeIn}`}
                  role="alert"
                >
                  <p>{error}</p>
                  <button
                    type="button"
                    className={styles.retry}
                    onClick={handleRetry}
                  >
                    Повторить запрос
                  </button>
                </div>
              ) : isLoading ? (
                <div
                  key="loading"
                  className={`${styles.loader} ${motion.fadeInDelayed}`}
                >
                  <span className={styles.spinner} aria-hidden="true" />
                  <span>Загрузка…</span>
                </div>
              ) : (
                <ClaimsList
                  key="list"
                  claims={claims}
                  selectedId={selectedId}
                  onSelect={handleSelect}
                />
              )}
            </div>
          </AnimatedHeight>
        </section>

        <ClaimDetails
          ref={detailsRef}
          claim={selectedClaim}
          isLoading={isLoading}
          onClose={clearSelection}
        />
      </div>
    </main>
  )
}
