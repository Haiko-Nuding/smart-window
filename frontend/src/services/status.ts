import { apiJson } from './api'
import type { HealthResponse, SystemStatus } from '../types/api'
export function getHealth(signal: AbortSignal) {
  return apiJson<HealthResponse>('/health', { signal })
}
export function getStatus(signal: AbortSignal) {
  return apiJson<SystemStatus>('/status', { signal })
}
