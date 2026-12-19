import { onMounted, onUnmounted, ref, shallowRef, computed } from 'vue'
import {
  makeSceneContext,
  type FloorplanResponse,
  type SceneContext,
} from '../services/floorplanAdapter'
import type { SystemStatus } from '../types/api'
import { getStatus } from '../services/status'
import { getFloorplan } from '../services/floorplan'

export function useFloorplan() {
  type SceneElement = HTMLElement & {
    plan: FloorplanResponse['plan']
    hass: SceneContext
    forceMap: boolean
    hideControls: boolean
    updateComplete?: Promise<unknown>
  }
  const host = ref<HTMLDivElement | null>(null)
  const model = shallowRef<FloorplanResponse | null>(null)
  const status = shallowRef<SystemStatus | null>(null)
  const loading = ref(false)
  const modelError = ref('')
  const statusError = ref('')
  const rendererError = ref('')
  const forceMap = ref(false)
  const lastUpdate = computed(() =>
    status.value
      ? new Date(status.value.fetched_at).toLocaleTimeString('de-CH', {
          timeZone: 'Europe/Zurich',
        })
      : '—',
  )
  let scene: SceneElement | null = null
  let timer: ReturnType<typeof setInterval> | undefined
  let modelRequest: AbortController | undefined
  let sensorRequest: AbortController | undefined
  let disposed = false
  let rendererReady = false

  async function readWithTimeout<T>(
    request: AbortController,
    load: (signal: AbortSignal) => Promise<T>,
  ): Promise<T> {
    const timeout = setTimeout(() => request.abort(), 15000)
    try {
      return await load(request.signal)
    } finally {
      clearTimeout(timeout)
    }
  }

  function updateScene() {
    if (scene && model.value)
      scene.hass = makeSceneContext(model.value.bindings, status.value)
  }

  async function loadRenderer() {
    if (rendererReady) return

    if (customElements.get('fp-scene')) {
      rendererReady = true
      return
    }

    const url = `${import.meta.env.BASE_URL}vendor/floorplan-3d/floorplan-3d.js`

    await new Promise<void>((resolve, reject) => {
      const script = document.createElement('script')

      script.type = 'module'
      script.src = url

      script.onload = () => resolve()

      script.onerror = () => {
        script.remove()

        reject(new Error('Floorplan-3D-Renderer konnte nicht geladen werden.'))
      }

      document.head.appendChild(script)
    })

    if (!customElements.get('fp-scene')) {
      throw new Error('fp-scene wurde nicht registriert.')
    }

    rendererReady = true
  }

  async function mountScene() {
    if (!model.value || !host.value || disposed) return
    try {
      await loadRenderer()
      if (disposed || !host.value || !model.value) return
      // The original component disposes its WebGL resources on disconnect.
      // Always create a new element when switching between 2D and 3D.
      if (scene) scene.remove()
      const element = document.createElement('fp-scene') as SceneElement
      element.plan = model.value.plan
      element.hass = makeSceneContext(model.value.bindings, status.value)
      element.forceMap = forceMap.value
      element.hideControls = false
      element.style.display = 'block'
      element.style.height = '100%'
      element.addEventListener('hass-more-info', (event) =>
        event.stopPropagation(),
      )
      scene = element
      host.value.replaceChildren(element)
      await element.updateComplete
      rendererError.value = ''
    } catch (error) {
      if (!disposed)
        rendererError.value =
          error instanceof Error
            ? error.message
            : 'Renderer konnte nicht gestartet werden.'
    }
  }

  async function refreshModel() {
    if (loading.value || disposed) return
    loading.value = true
    modelError.value = ''
    const request = new AbortController()
    modelRequest = request
    try {
      const result = await readWithTimeout(request, getFloorplan)
      if (disposed) return
      if (
        result.version !== 1 ||
        !Array.isArray(result.plan?.rooms) ||
        !result.bindings
      )
        throw new Error('Ungültiges Modell.')
      const changed = !model.value || result.revision !== model.value.revision
      model.value = result
      if (changed && scene) {
        scene.plan = result.plan
        updateScene()
      } else if (!scene || rendererError.value) await mountScene()
      else updateScene()
    } catch (error) {
      if (!disposed)
        modelError.value = request.signal.aborted
          ? 'Zeitüberschreitung'
          : error instanceof Error
            ? error.message
            : 'Modell nicht verfügbar'
    } finally {
      loading.value = false
      modelRequest = undefined
    }
  }

  async function refreshSensors() {
    if (sensorRequest || disposed) return
    const request = new AbortController()
    sensorRequest = request
    try {
      const result = await readWithTimeout(request, getStatus)
      if (disposed) return
      if (result.home_assistant !== 'online' || !Array.isArray(result.rooms))
        throw new Error('Ungültige Sensorantwort')
      status.value = result
      statusError.value = ''
    } catch (error) {
      if (disposed) return
      // The upstream renderer may pose an unknown window as closed. Do not show
      // old or missing states as a trustworthy live 3D scene.
      status.value = null
      statusError.value = request.signal.aborted
        ? 'Zeitüberschreitung'
        : error instanceof Error
          ? error.message
          : 'Sensordaten nicht verfügbar'
    } finally {
      sensorRequest = undefined
      if (!disposed) updateScene()
    }
  }

  function changeMode() {
    forceMap.value = !forceMap.value
    void mountScene()
  }
  function onVisibility() {
    if (document.visibilityState === 'visible') void refreshSensors()
  }
  onMounted(() => {
    void refreshModel()
    void refreshSensors()
    timer = setInterval(() => void refreshSensors(), 5000)
    document.addEventListener('visibilitychange', onVisibility)
  })
  onUnmounted(() => {
    disposed = true
    clearInterval(timer)
    modelRequest?.abort()
    sensorRequest?.abort()
    scene?.remove()
    scene = null
    document.removeEventListener('visibilitychange', onVisibility)
  })
  const unknownWindows = computed(
    () =>
      !status.value ||
      Object.keys(model.value?.bindings ?? {}).some(
        (id) =>
          !status.value?.rooms.some(
            (r) =>
              r.id === id && (r.window === 'open' || r.window === 'closed'),
          ),
      ),
  )
  return {
    host,
    model,
    status,
    loading,
    modelError,
    statusError,
    rendererError,
    forceMap,
    lastUpdate,
    unknownWindows,
    refreshModel,
    changeMode,
  }
}
