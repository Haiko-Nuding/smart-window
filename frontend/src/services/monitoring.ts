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
interface Snapshot { rooms: MonitorRoom[]; enabled: boolean; checked_at: string }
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
      const [s,a,h] = await Promise.all([get<Snapshot>('/monitoring',c), withAlerts ? get<AlertEvent[]>('/alerts/active',c) : Promise.resolve([]),withAlerts ? get<AlertEvent[]>('/alerts?limit=100',c) : Promise.resolve([])])
      if (!disposed && !c.signal.aborted) { snapshot.value=s; active.value=a; history.value=h; monitorError.value='' }
    } catch (e) { if (!disposed && pending===c) { snapshot.value=null; active.value=[]; history.value=[]; monitorError.value=e instanceof Error ? e.message : 'Abruf fehlgeschlagen' } }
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
