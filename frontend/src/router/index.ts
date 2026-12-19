import { createRouter, createWebHashHistory } from 'vue-router'
import DashboardView from '../views/DashboardView.vue'
import FloorplanView from '../views/FloorplanView.vue'
import AlertsView from '../views/AlertsView.vue'

export default createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'dashboard', component: DashboardView },
    { path: '/3d', name: 'floorplan', component: FloorplanView },
    { path: '/alerts', name: 'alerts', component: AlertsView },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior() {
    return { top: 0 }
  },
})
