import { apiJson } from './api'
import type { FloorplanResponse } from './floorplanAdapter'
export function getFloorplan(signal: AbortSignal) {
  return apiJson<FloorplanResponse>('/floorplan', { signal })
}
