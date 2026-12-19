import { apiJson } from './api'
import type { MonitoringSettings } from '../types/monitoring'
export function getSettings(signal: AbortSignal) {
  return apiJson<MonitoringSettings>('/settings', { signal })
}
export function saveSettings(
  settings: MonitoringSettings,
  signal: AbortSignal,
) {
  return apiJson<MonitoringSettings>('/settings', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settings),
    signal,
  })
}
