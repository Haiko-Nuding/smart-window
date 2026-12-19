export interface MonitorRoom {
  room_id: string
  name: string
  fresh: boolean
  last_window?: 'open' | 'closed' | 'unknown'
  opened_at?: string | null
  last_opened_at?: string | null
  last_closed_at?: string | null
  last_open_duration?: number | null
  timing_uncertain?: boolean
  override_active: boolean
  suppressed_until: string | null
  active_alert_count: number
  normal_since?: string | null
  critical_since?: string | null
  level?: 'none' | 'normal' | 'critical'
}
export interface AlertEvent {
  id: string
  room_id: string
  kind: 'normal' | 'critical' | 'evening' | 'outage'
  severity: string
  created_at: string
  acknowledged_at: string | null
  resolved_at: string | null
  resolution: string | null
  payload: { temperature_c?: number | null; reason?: string }
}
export interface Snapshot {
  rooms: MonitorRoom[]
  enabled: boolean
  checked_at: string
  active_alerts?: AlertEvent[]
  alert_history?: AlertEvent[]
}

export interface MonitoringSettings {
  enabled: boolean
  evening_enabled: boolean
  reminder_time: string
  normal_temperature_c: number
  critical_temperature_c: number
  normal_delay_seconds: number
  critical_delay_seconds: number
  outage_delay_seconds: number
  hysteresis_c: number
  override_end_time: string
}
