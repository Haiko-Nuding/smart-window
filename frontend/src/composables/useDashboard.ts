import { computed, onMounted, onUnmounted, ref, watch, type Ref } from 'vue'
import type { Connection, HealthResponse, SystemStatus } from '../types/api'
import { getHealth, getStatus } from '../services/status'

export function useDashboard(active: Ref<boolean> = ref(true)) {
  const health = ref<HealthResponse | null>(null)
  const system = ref<SystemStatus | null>(null)
  const loading = ref(false)
  const error = ref('')
  const backend = ref<Connection>('pending')
  const homeAssistant = ref<Connection>('pending')
  const now = ref(Date.now())
  const lastSuccess = ref<number | null>(null)
  const REFRESH_INTERVAL = 5000
  let refreshTimer: ReturnType<typeof setInterval> | undefined
  let controller: AbortController | undefined
  let disposed = false

  const rooms = computed(() => system.value?.rooms ?? [])
  const stale = computed(
    () =>
      !!system.value &&
      (!!error.value || (lastSuccess.value !== null && now.value - lastSuccess.value > 15000)),
  )
  const lastUpdate = computed(() =>
    system.value
      ? new Date(system.value.fetched_at).toLocaleTimeString('de-CH', {
          timeZone: 'Europe/Zurich',
        })
      : 'Noch keine Daten',
  )

  async function refreshData() {
    now.value = Date.now()
    if (loading.value || disposed || !active.value) return
    loading.value = true
    const request = new AbortController()
    controller = request
    const timeout = setTimeout(() => request.abort(), 10000)
    let healthConfirmed = false
    try {
      health.value = await getHealth(request.signal)
      healthConfirmed = health.value.status === 'ok'
      backend.value = healthConfirmed ? 'online' : 'unconfirmed'
      if (!healthConfirmed) throw new Error('Backend meldet einen Fehler')

      const result = await getStatus(request.signal)
      if (result.home_assistant !== 'online' || !Array.isArray(result.rooms)) {
        throw new Error('Ungültige Statusantwort')
      }
      system.value = result
      homeAssistant.value = 'online'
      lastSuccess.value = Date.now()
      error.value = ''
    } catch (err) {
      if (disposed) return
      backend.value = healthConfirmed ? 'online' : 'unconfirmed'
      homeAssistant.value = 'unconfirmed'
      error.value = request.signal.aborted
        ? 'Zeitüberschreitung beim Datenabruf'
        : err instanceof Error
          ? err.message
          : 'Unbekannter Verbindungsfehler'
    } finally {
      clearTimeout(timeout)
      now.value = Date.now()
      loading.value = false
      controller = undefined
    }
  }
  function onVisibilityChange() {
    if (document.visibilityState === 'visible') void refreshData()
  }
  function updatePolling(enabled: boolean) {
    clearInterval(refreshTimer)
    if (!enabled) return
    void refreshData()
    refreshTimer = setInterval(() => void refreshData(), REFRESH_INTERVAL)
  }
  onMounted(() => {
    updatePolling(active.value)
    document.addEventListener('visibilitychange', onVisibilityChange)
  })
  watch(active, updatePolling)
  onUnmounted(() => {
    disposed = true
    clearInterval(refreshTimer)
    controller?.abort()
    document.removeEventListener('visibilitychange', onVisibilityChange)
  })
  return {
    health,
    system,
    loading,
    error,
    backend,
    homeAssistant,
    rooms,
    stale,
    lastUpdate,
    refreshData,
  }
}
