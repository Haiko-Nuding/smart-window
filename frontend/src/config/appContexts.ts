import type { AppContext, ContextId } from '../types/context'

export const appContexts = {
  home: {
    id: 'home',
    label: 'Home',
    icon: 'home',
    tabs: [
      { name: 'dashboard', path: '/', label: 'Dashboard', icon: 'dashboard' },
      { name: 'floorplan', path: '/3d', label: '3D View', icon: 'cube' },
      { name: 'alerts', path: '/alerts', label: 'Warnlogik', icon: 'bell' },
    ],
  },
  westside: {
    id: 'westside',
    label: 'Westside',
    icon: 'shopping-bag',
    tabs: [
      { name: 'westside-live', path: '/westside', label: 'Live Status', icon: 'activity' },
      {
        name: 'westside-family',
        path: '/westside/family',
        label: 'Family & Friends',
        icon: 'people',
      },
      {
        name: 'westside-alerts',
        path: '/westside/alerts',
        label: 'Alerts & Settings',
        icon: 'bell',
      },
    ],
  },
} as const satisfies Record<ContextId, AppContext>

export type TabName = (typeof appContexts)[ContextId]['tabs'][number]['name']

export const contextList = Object.values(appContexts)

export function isContextId(value: unknown): value is ContextId {
  return contextList.some((context) => context.id === value)
}

export function contextForTab(name: unknown): ContextId | undefined {
  return contextList.find((context) => context.tabs.some((tab) => tab.name === name))?.id
}

export function tabIndex(context: ContextId, name: unknown): number {
  return appContexts[context].tabs.findIndex((tab) => tab.name === name)
}

export function tabName(context: ContextId, index: number): TabName | undefined {
  return appContexts[context].tabs[index]?.name
}

export function firstTab(context: ContextId): TabName {
  return appContexts[context].tabs[0].name
}
