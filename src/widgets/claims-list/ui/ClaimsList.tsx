import { StatusBadge, type Claim } from '@/entities/claim'
import { motion } from '@/shared/styles'
import styles from './ClaimsList.module.css'

interface ClaimsListProps {
  claims: Claim[]
  selectedId: string | null
  onSelect: (id: string) => void
}

export function ClaimsList({ claims, selectedId, onSelect }: ClaimsListProps) {
  if (claims.length === 0) {
    return (
      <p className={`${styles.empty} ${motion.fadeIn}`}>
        Нет обращений по выбранному фильтру
      </p>
    )
  }

  return (
    <ul className={styles.list} aria-label="Обращения">
      {claims.map((claim, index) => {
        const selected = claim.id === selectedId
        return (
          <li
            key={claim.id}
            className={motion.fadeIn}
            style={{ animationDelay: `${index * 40}ms` }}
          >
            <button
              type="button"
              aria-pressed={selected}
              className={
                selected ? `${styles.item} ${styles.selected}` : styles.item
              }
              onClick={() => onSelect(claim.id)}
            >
              <span className={styles.top}>
                <span className={styles.id}>{claim.id}</span>
                <StatusBadge status={claim.status} />
              </span>
              <span className={styles.subject}>{claim.subject}</span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
