import type { ClaimStatus } from '../model/types'

export function statusLabel(status: ClaimStatus): string {
  switch (status) {
    case 'new':
      return 'Новое'
    case 'in_progress':
      return 'В работе'
  }
}
