import type { Component } from 'vue'
import type { TabName } from './appContexts'
import DashboardView from '../views/DashboardView.vue'
import FloorplanView from '../views/FloorplanView.vue'
import AlertsView from '../views/AlertsView.vue'
import LiveStatusView from '../views/westside/LiveStatusView.vue'
import FamilyFriendsView from '../views/westside/FamilyFriendsView.vue'
import AlertsSettingsView from '../views/westside/AlertsSettingsView.vue'

export const tabViews = {
  dashboard: DashboardView,
  floorplan: FloorplanView,
  alerts: AlertsView,
  'westside-live': LiveStatusView,
  'westside-family': FamilyFriendsView,
  'westside-alerts': AlertsSettingsView,
} satisfies Record<TabName, Component>
