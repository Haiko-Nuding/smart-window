<script setup lang="ts">
import { useMonitoring } from '../composables/useMonitoring'
import SectionHeader from '../components/ui/SectionHeader.vue'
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
} = useMonitoring(true)
</script>
<template>
  <section class="sw-view" aria-labelledby="alerts-title">
    <SectionHeader
      eyebrow="ÜBERWACHUNG"
      title="Warnlogik"
      title-id="alerts-title"
    />
    <p class="sw-view-intro">Deine Regeln für Fenster und Raumklima.</p>
    <BaseNotice v-if="monitorError" role="alert"
      >Aktualisierung fehlgeschlagen: {{ monitorError }}.
      {{
        snapshot
          ? 'Letzte bekannte Daten werden angezeigt.'
          : 'Noch keine bestätigten Daten.'
      }}</BaseNotice
    >
    <BaseNotice v-if="actionError" role="alert">{{ actionError }}</BaseNotice>
    <BaseNotice v-if="snapshot && !snapshot.enabled"
      >Überwachung deaktiviert.</BaseNotice
    >
    <BaseNotice v-if="snapshot && snapshot.rooms.some((r) => !r.fresh)"
      >Mindestens ein Monitoring-Zustand ist nicht aktuell.</BaseNotice
    >
    <ActiveAlerts
      :snapshot="snapshot"
      :active="active"
      :monitor-error="monitorError"
      :acting="acting"
      @acknowledge="acknowledge"
    />
    <NightOverrides
      :snapshot="snapshot"
      :monitor-error="monitorError"
      :acting="acting"
      @override="override"
    />
    <AlertHistory :snapshot="snapshot" :history="history" />
    <WarningSettings @saved="refresh" />
  </section>
</template>
