import { statusLabel } from '../lib/statusLabel'
import type { ClaimStatus } from '../model/types'
import styles from './StatusBadge.module.css'

const statusClass: Record<ClaimStatus, string> = {
  new: styles.new,
  in_progress: styles.inProgress,
}

export function StatusBadge({ status }: { status: ClaimStatus }) {
  return (
    <span className={`${styles.badge} ${statusClass[status]}`}>
      {statusLabel(status)}
    </span>
  )
}
