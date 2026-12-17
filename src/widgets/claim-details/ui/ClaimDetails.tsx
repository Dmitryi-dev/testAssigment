import type { Ref } from 'react'
import { StatusBadge, type Claim } from '@/entities/claim'
import { glass, motion } from '@/shared/styles'
import { AnimatedHeight } from '@/shared/ui'
import styles from './ClaimDetails.module.css'

interface ClaimDetailsProps {
  claim: Claim | null
  isLoading: boolean
  onClose: () => void
  ref?: Ref<HTMLElement>
}

export function ClaimDetails({ claim, isLoading, onClose, ref }: ClaimDetailsProps) {
  return (
    <section
      ref={ref}
      className={`${styles.root} ${glass.surface}`}
      aria-label="Детали обращения"
    >
      <div className={styles.header}>
        <h2>Детали</h2>
        {claim ? (
          <button
            type="button"
            className={`${styles.close} ${motion.fadeIn}`}
            onClick={onClose}
            aria-label="Закрыть детали"
            title="Закрыть (Esc)"
          >
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
              <path
                d="M1 1l10 10M11 1L1 11"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </button>
        ) : null}
      </div>

      <AnimatedHeight>
        {claim ? (
          <dl key={claim.id} className={`${styles.fields} ${motion.fadeIn}`}>
            <div>
              <dt>ID</dt>
              <dd>{claim.id}</dd>
            </div>
            <div>
              <dt>Тема</dt>
              <dd>{claim.subject}</dd>
            </div>
            <div>
              <dt>Статус</dt>
              <dd>
                <StatusBadge status={claim.status} />
              </dd>
            </div>
          </dl>
        ) : (
          <p
            key={isLoading ? 'loading' : 'empty'}
            className={`${styles.placeholder} ${motion.fadeIn}`}
          >
            {isLoading
              ? 'Детали появятся после загрузки списка'
              : 'Выберите обращение из списка'}
          </p>
        )}
      </AnimatedHeight>
    </section>
  )
}
