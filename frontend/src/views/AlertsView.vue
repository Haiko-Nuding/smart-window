<script setup lang="ts">
import { useAppMonitoring } from '../composables/useAppMonitoring'
import { f7, f7ready } from 'framework7-vue'
import BaseNotice from '../components/ui/BaseNotice.vue'
import ActiveAlerts from '../components/alerts/ActiveAlerts.vue'
import NightOverrides from '../components/alerts/NightOverrides.vue'
import AlertHistory from '../components/alerts/AlertHistory.vue'
import WarningSettings from '../components/alerts/WarningSettings.vue'

const {
  snapshot,
  active,
  history,
  monitorError,
  actionError,
  acting,
  acknowledge,
  override,
  refresh,
} = useAppMonitoring()

async function confirmAlert(id: string) {
  if (acting.value || monitorError.value) return
  await acknowledge(id)
  if (actionError.value || monitorError.value) return
  if (
    ![...active.value, ...history.value].some((event) => event.id === id && event.acknowledged_at)
  )
    return
  f7ready(() => {
    f7.toast
      .create({
        text: 'Warnung bestätigt',
        position: 'bottom',
        closeTimeout: 2200,
        destroyOnClose: true,
      })
      .open()
  })
}
</script>
<template>
  <section class="sw-view" aria-label="Warnlogik">
    <BaseNotice v-if="monitorError" role="alert"
      >Aktualisierung fehlgeschlagen: {{ monitorError }}.
      {{
        snapshot ? 'Letzte bekannte Daten werden angezeigt.' : 'Noch keine bestätigten Daten.'
      }}</BaseNotice
    >
    <BaseNotice v-if="actionError" role="alert">{{ actionError }}</BaseNotice>
    <BaseNotice v-if="snapshot && !snapshot.enabled">Überwachung deaktiviert.</BaseNotice>
    <BaseNotice v-if="snapshot && snapshot.rooms.some((r) => !r.fresh)"
      >Mindestens ein Monitoring-Zustand ist nicht aktuell.</BaseNotice
    >
    <ActiveAlerts
      :snapshot="snapshot"
      :active="active"
      :monitor-error="monitorError"
      :acting="acting"
      @acknowledge="confirmAlert"
    />
    <NightOverrides
      :snapshot="snapshot"
      :monitor-error="monitorError"
      :acting="acting"
      @override="override"
    />
    <WarningSettings @saved="refresh" />
    <AlertHistory :snapshot="snapshot" :history="history" />
  </section>
</template>

<style scoped>
.sw-view :deep(.notice) {
  margin-inline: 16px;
}
</style>
