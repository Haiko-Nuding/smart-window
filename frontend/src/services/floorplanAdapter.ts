import type { SystemStatus } from '../types/api'
export type { RoomStatus, SystemStatus } from '../types/api'
export type Bindings = Record<
  string,
  { window: string; temperature: string; humidity: string }
>
export interface FloorplanResponse {
  version: number
  revision: number
  plan: {
    settings: Record<string, unknown>
    floors: unknown[]
    rooms: unknown[]
    openings: unknown[]
    items: unknown[]
    furniture: unknown[]
  }
  bindings: Bindings
}
interface EntityState {
  entity_id: string
  state: string
  attributes: {
    friendly_name: string
    device_class: string
    unit_of_measurement?: string
  }
}
export interface SceneContext {
  states: Record<string, EntityState>
  areas: Record<string, never>
  devices: Record<string, never>
  entities: Record<string, never>
  language: string
  locale: { language: string }
  callService: (...args: unknown[]) => Promise<void>
}

// Never forward credentials or Home Assistant write operations to the renderer.
export function makeSceneContext(
  bindings: Bindings,
  status: SystemStatus | null,
): SceneContext {
  const states: Record<string, EntityState> = {}
  for (const [roomId, ids] of Object.entries(bindings)) {
    const room = status?.rooms.find((r) => r.id === roomId)
    const label = room?.name ?? roomId
    function add(
      id: string,
      state: string,
      kind: string,
      name: string,
      unit?: string,
    ) {
      states[id] = {
        entity_id: id,
        state,
        attributes: {
          friendly_name: `${label} ${name}`,
          device_class: kind,
          ...(unit ? { unit_of_measurement: unit } : {}),
        },
      }
    }
    function numeric(value: number | null | undefined): string {
      return typeof value === 'number' && Number.isFinite(value)
        ? String(value)
        : 'unavailable'
    }
    add(
      ids.window,
      room?.window === 'open'
        ? 'on'
        : room?.window === 'closed'
          ? 'off'
          : 'unavailable',
      'window',
      'Fenster',
    )
    add(
      ids.temperature,
      numeric(room?.temperature_c),
      'temperature',
      'Temperatur',
      '°C',
    )
    add(
      ids.humidity,
      numeric(room?.humidity_percent),
      'humidity',
      'Luftfeuchtigkeit',
      '%',
    )
  }
  return {
    states,
    areas: {},
    devices: {},
    entities: {},
    language: 'de',
    locale: { language: 'de-CH' },
    callService: async () => {
      /* Read-only: no device actions. */
    },
  }
}
