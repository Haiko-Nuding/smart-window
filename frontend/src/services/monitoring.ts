import { ref, onMounted, onUnmounted } from 'vue'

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
  payload: {temperature_c?: number | null; reason?: string}
}
interface Snapshot { rooms: MonitorRoom[]; enabled: boolean; checked_at: string; active_alerts?: AlertEvent[]; alert_history?: AlertEvent[] }
export function formatStamp(value?: string | null): string {
  return value ? new Date(value).toLocaleString('de-CH', {timeZone:'Europe/Zurich', dateStyle:'short', timeStyle:'short'}) : 'Unbekannt'
}
export function duration(seconds?: number | null): string {
  if (seconds == null || !Number.isFinite(seconds) || seconds < 0) return 'Unbekannt'
  const s = Math.floor(seconds)
  return `${Math.floor(s/3600) ? Math.floor(s/3600)+' Std. ' : ''}${Math.floor(s%3600/60)} Min. ${s%60} Sek.`
}
export function useMonitoring(withAlerts = false) {
  const snapshot = ref<Snapshot | null>(null)
  const active = ref<AlertEvent[]>([])
  const history = ref<AlertEvent[]>([])
  const monitorError = ref('')
  const actionError = ref('')
  const acting = ref(false)
  let disposed = false
  let timer: ReturnType<typeof setInterval> | undefined
  let pending: AbortController | undefined
  let action: AbortController | undefined
  async function get<T>(path: string, controller: AbortController): Promise<T> {
    const r = await fetch('/api/v1'+path, {cache:'no-store',signal:controller.signal})
    if (!r.ok) throw new Error(`HTTP ${r.status}`)
    return await r.json() as T
  }
  async function refresh() {
    if (disposed || pending || acting.value) return
    const c = new AbortController(); pending = c
    const timeout = setTimeout(()=>c.abort(),10000)
    try {
      const s = await get<Snapshot>(withAlerts ? '/monitoring?include_alerts=true' : '/monitoring',c)
      if (disposed || pending !== c) return
      if (c.signal.aborted) throw new Error('Zeitüberschreitung')
      if (!Array.isArray(s.rooms) || (withAlerts && (!Array.isArray(s.active_alerts) || !Array.isArray(s.alert_history)))) {
        throw new Error('Ungültige Monitoring-Antwort')
      }
      snapshot.value=s; active.value=s.active_alerts ?? []; history.value=s.alert_history ?? []; monitorError.value=''
    } catch (e) {
      // Keep the last successful snapshot visible, but explicitly mark it stale.
      if (!disposed && pending===c) monitorError.value=e instanceof Error ? e.message : 'Abruf fehlgeschlagen'
    }
    finally { clearTimeout(timeout); if (pending===c) pending=undefined }
  }
  async function mutate(path: string, method: 'POST'|'PUT'|'DELETE') {
    if (acting.value || disposed) return
    acting.value=true; actionError.value=''; pending?.abort(); pending=undefined
    const c=new AbortController(); action=c
    const timeout=setTimeout(()=>c.abort(),10000)
    try { const r=await fetch('/api/v1'+path,{method,signal:c.signal}); if(!r.ok) throw new Error(`HTTP ${r.status}`) }
    catch(e) { if(!disposed) actionError.value='Aktion nicht bestätigt. '+(e instanceof Error?e.message:'Fehler') }
    finally { clearTimeout(timeout); action=undefined; acting.value=false; if(!disposed) await refresh() }
  }
  function visible(){ if(document.visibilityState==='visible') void refresh() }
  onMounted(()=>{void refresh();timer=setInterval(()=>void refresh(),5000);document.addEventListener('visibilitychange',visible)})
  onUnmounted(()=>{disposed=true;clearInterval(timer);pending?.abort();action?.abort();document.removeEventListener('visibilitychange',visible)})
  return {snapshot,active,history,monitorError,actionError,acting,refresh,mutate}
}
