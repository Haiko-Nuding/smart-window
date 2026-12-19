import { inject, onMounted, onUnmounted, provide, type InjectionKey } from 'vue'
import { getSettings, saveSettings } from '../services/settings'
import { createSettingsController } from './settingsController'

type Settings = ReturnType<typeof createSettingsController>
const key: InjectionKey<Settings> = Symbol('app-settings')

export function provideAppSettings(onSaved: () => void | Promise<void>) {
  const state = createSettingsController({ load: getSettings, save: saveSettings }, onSaved)
  function beforeUnload(event: BeforeUnloadEvent) {
    if (!state.pending.value) return
    event.preventDefault()
    event.returnValue = ''
  }

  onMounted(() => window.addEventListener('beforeunload', beforeUnload))
  onUnmounted(() => {
    window.removeEventListener('beforeunload', beforeUnload)
    state.dispose()
  })
  provide(key, state)
  return state
}

export function useSettings() {
  const state = inject(key)
  if (!state) throw new Error('Settings provider missing')
  onMounted(() => void state.load())
  return state
}
