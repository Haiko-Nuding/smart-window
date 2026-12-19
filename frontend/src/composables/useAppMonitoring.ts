import { inject, provide, type InjectionKey } from 'vue'
import { useMonitoring } from './useMonitoring'

type Monitoring = ReturnType<typeof useMonitoring>
const key: InjectionKey<Monitoring> = Symbol('app-monitoring')

export function provideAppMonitoring() {
  const monitoring = useMonitoring(true)
  provide(key, monitoring)
  return monitoring
}

export function useAppMonitoring() {
  const monitoring = inject(key)
  if (!monitoring) throw new Error('Monitoring provider missing')
  return monitoring
}
