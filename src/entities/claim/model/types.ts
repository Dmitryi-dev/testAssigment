export type ClaimStatus = 'new' | 'in_progress'
export type ClaimFilter = 'all' | 'new' | 'in_progress'

export interface Claim {
  id: string
  subject: string
  status: ClaimStatus
}

export type ListScenario = 'success' | 'empty' | 'error'
