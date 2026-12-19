export type ContextId = 'home' | 'westside'

export type NavigationIconName =
  'home' | 'shopping-bag' | 'dashboard' | 'cube' | 'bell' | 'activity' | 'people' | 'close'

export interface ContextTab {
  name: string
  path: string
  label: string
  icon: NavigationIconName
}

export interface AppContext {
  id: ContextId
  label: string
  icon: NavigationIconName
  tabs: readonly ContextTab[]
}
