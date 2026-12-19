import { apiJson, apiRequest } from './api'
import type { Snapshot } from '../types/monitoring'

export function getMonitoring(withAlerts: boolean, signal: AbortSignal) {
  return apiJson<Snapshot>(
    withAlerts ? '/monitoring?include_alerts=true' : '/monitoring',
    { signal },
  )
}

export async function acknowledgeAlert(id: string, signal: AbortSignal) {
  await apiRequest(`/alerts/${encodeURIComponent(id)}/acknowledge`, {
    method: 'POST',
    signal,
  })
}

export async function setNightOverride(
  id: string,
  enabled: boolean,
  signal: AbortSignal,
) {
  await apiRequest(`/rooms/${encodeURIComponent(id)}/override`, {
    method: enabled ? 'PUT' : 'DELETE',
    signal,
  })
}
