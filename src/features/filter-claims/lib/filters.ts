import type { ClaimFilter } from '@/entities/claim'

export const FILTERS: ClaimFilter[] = ['all', 'new', 'in_progress']

export function filterTabId(filter: ClaimFilter): string {
  return `filter-${filter}`
}
