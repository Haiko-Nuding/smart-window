<script setup lang="ts">
import { toRef } from 'vue'
import { useDashboard } from '../composables/useDashboard'
import { useAppMonitoring } from '../composables/useAppMonitoring'
import ConnectionStatus from '../components/dashboard/ConnectionStatus.vue'
import DashboardSummary from '../components/dashboard/DashboardSummary.vue'
import RoomList from '../components/dashboard/RoomList.vue'
import SectionHeader from '../components/ui/SectionHeader.vue'
import BaseButton from '../components/ui/BaseButton.vue'
import BaseNotice from '../components/ui/BaseNotice.vue'
const props = withDefaults(defineProps<{ active?: boolean }>(), { active: true })
const {
  health,
  system,
  rooms,
  loading,
  error,
  backend,
  homeAssistant,
  stale,
  lastUpdate,
  refreshData,
} = useDashboard(toRef(props, 'active'))
const { snapshot, monitorError, refresh: refreshMonitoring } = useAppMonitoring()
function refresh() {
  void refreshData()
  void refreshMonitoring()
}
</script>
<template>
  <section class="sw-dashboard" aria-label="Dashboard">
    <ConnectionStatus :backend="backend" :home-assistant="homeAssistant" />
    <SectionHeader eyebrow="ÜBERSICHT" title="Deine Räume">
      <BaseButton
        :loading="loading"
        compact
        aria-label="Sensordaten aktualisieren"
        @click="refresh"
      >
        <template #icon>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" />
          </svg>
        </template>
        Aktualisieren
      </BaseButton>
    </SectionHeader>
    <BaseNotice v-if="error || stale">
      <strong>{{
        error ? 'Verbindung nicht bestätigt' : 'Letzter Datenabruf liegt länger zurück'
      }}</strong>
      <p v-if="error">{{ error }}</p>
      <p v-if="system">
        Die folgenden Werte stammen vom letzten erfolgreichen Abruf und sind möglicherweise
        veraltet.
      </p>
    </BaseNotice>
    <p v-if="loading && !system" class="sw-empty" role="status">Sensordaten werden geladen …</p>
    <p v-else-if="!system && !loading && !error" class="sw-empty">
      Noch keine Sensordaten verfügbar.
    </p>
    <div v-if="system">
      <DashboardSummary :rooms="rooms" :stale="stale" />
      <RoomList :rooms="rooms" :snapshot="snapshot" :monitor-error="monitorError" :stale="stale" />
    </div>
    <footer class="dashboard-footer">
      <p>
        Letzter erfolgreicher Abruf: <strong>{{ lastUpdate }}</strong>
      </p>
      <p>Aktualisierung alle 5 Sekunden bei geöffneter App.</p>
      <p class="version">Smart Window · API {{ health?.version ?? '—' }}</p>
    </footer>
  </section>
</template>
<style scoped>
.dashboard-footer {
  text-align: center;
  font-size: 0.72rem;
  line-height: 1.6;
  color: var(--sw-muted);
  padding-top: 24px;
}

.dashboard-footer p {
  margin: 3px 0;
}

.version {
  padding-top: 9px;
}
</style>
