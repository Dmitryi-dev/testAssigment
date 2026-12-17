import { createDemoBaggageService } from '@/entities/claim'
import { ClaimsQueuePage } from '@/pages/claims-queue'

const service = createDemoBaggageService()

function App() {
  return <ClaimsQueuePage service={service} />
}

export default App
