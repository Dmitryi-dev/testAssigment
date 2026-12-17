import type { ClaimFilter } from '@/entities/claim'

export function filterLabel(filter: ClaimFilter): string {
  switch (filter) {
    case 'all':
      return 'Все'
    case 'new':
      return 'Новые'
    case 'in_progress':
      return 'В работе'
  }
}
