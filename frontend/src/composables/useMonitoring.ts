import { ref, onMounted, onUnmounted } from 'vue'
import type { Snapshot, AlertEvent } from '../types/monitoring'
import {
  getMonitoring,
  acknowledgeAlert,
  setNightOverride,
} from '../services/monitoring'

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
  async function refresh() {
    if (disposed || pending || acting.value) return
    const c = new AbortController()
    pending = c
    const timeout = setTimeout(() => c.abort(), 10000)
    try {
      const s = await getMonitoring(withAlerts, c.signal)
      if (disposed || pending !== c) return
      if (c.signal.aborted) throw new Error('Zeitüberschreitung')
      if (
        !Array.isArray(s.rooms) ||
        (withAlerts &&
          (!Array.isArray(s.active_alerts) || !Array.isArray(s.alert_history)))
      ) {
        throw new Error('Ungültige Monitoring-Antwort')
      }
      snapshot.value = s
      active.value = s.active_alerts ?? []
      history.value = s.alert_history ?? []
      monitorError.value = ''
    } catch (e) {
      // Keep the last successful snapshot visible, but explicitly mark it stale.
      if (!disposed && pending === c)
        monitorError.value =
          e instanceof Error ? e.message : 'Abruf fehlgeschlagen'
    } finally {
      clearTimeout(timeout)
      if (pending === c) pending = undefined
    }
  }
  async function mutate(run: (signal: AbortSignal) => Promise<void>) {
    if (acting.value || disposed) return
    acting.value = true
    actionError.value = ''
    pending?.abort()
    pending = undefined
    const c = new AbortController()
    action = c
    const timeout = setTimeout(() => c.abort(), 10000)
    try {
      await run(c.signal)
    } catch (e) {
      if (!disposed)
        actionError.value =
          'Aktion nicht bestätigt. ' +
          (e instanceof Error ? e.message : 'Fehler')
    } finally {
      clearTimeout(timeout)
      action = undefined
      acting.value = false
      if (!disposed) await refresh()
    }
  }
  function acknowledge(id: string) {
    return mutate((signal) => acknowledgeAlert(id, signal))
  }
  function override(id: string, enabled: boolean) {
    return mutate((signal) => setNightOverride(id, enabled, signal))
  }
  function visible() {
    if (document.visibilityState === 'visible') void refresh()
  }
  onMounted(() => {
    void refresh()
    timer = setInterval(() => void refresh(), 5000)
    document.addEventListener('visibilitychange', visible)
  })
  onUnmounted(() => {
    disposed = true
    clearInterval(timer)
    pending?.abort()
    action?.abort()
    document.removeEventListener('visibilitychange', visible)
  })
  return {
    snapshot,
    active,
    history,
    monitorError,
    actionError,
    acting,
    refresh,
    acknowledge,
    override,
  }
}
