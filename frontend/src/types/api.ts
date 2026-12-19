export type WindowState = 'open' | 'closed' | 'unknown'
export type Connection = 'pending' | 'online' | 'unconfirmed'
export interface HealthResponse {
  service: string
  status: string
  version: string
}
export interface RoomStatus {
  id: string
  name: string
  device: string
  window: WindowState
  temperature_c: number | null
  humidity_percent: number | null
  data_status: 'complete' | 'partial' | 'unavailable'
}
export interface SystemStatus {
  home_assistant: 'online'
  fetched_at: string
  rooms: RoomStatus[]
}
