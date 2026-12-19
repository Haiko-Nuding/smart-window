<script setup lang="ts">
import { computed } from 'vue'
import type { RoomStatus } from '../../types/api'
import StatisticCard from '../ui/StatisticCard.vue'
const props = defineProps<{ rooms: RoomStatus[]; stale: boolean }>()
const openWindows = computed(
  () => props.rooms.filter((r) => r.window === 'open').length,
)
const unknownWindows = computed(
  () => props.rooms.filter((r) => r.window === 'unknown').length,
)
const totalSensors = computed(() => props.rooms.length * 3)
const availableSensors = computed(() =>
  props.rooms.reduce(
    (count, r) =>
      count +
      Number(r.window !== 'unknown') +
      Number(r.temperature_c !== null) +
      Number(r.humidity_percent !== null),
    0,
  ),
)
const tone = computed(() =>
  props.stale || unknownWindows.value > 0
    ? 'unknown'
    : openWindows.value > 0
      ? 'open'
      : 'closed',
)
const windowNote = computed(() =>
  unknownWindows.value
    ? `${unknownWindows.value} unbekannt`
    : props.stale
      ? 'Letzter bekannter Stand'
      : 'Fensterzustände',
)
const sensorNote = computed(() =>
  props.stale
    ? 'Letzter bekannter Stand'
    : availableSensors.value === totalSensors.value
      ? 'Alle Daten vorhanden'
      : 'Daten teilweise fehlend',
)
</script>
<template>
  <section class="summary" aria-label="Sensorübersicht">
    <StatisticCard
      label="Offene Fenster"
      :value="openWindows"
      :total="rooms.length"
      :note="windowNote"
      :tone="tone"
      :stale="stale"
    />
    <StatisticCard
      label="Verfügbare Sensoren"
      :value="availableSensors"
      :total="totalSensors"
      :note="sensorNote"
      :stale="stale"
    />
  </section>
</template>
<style scoped>
.summary {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 16px;
}
@media (min-width: 640px) {
  .summary {
    gap: 16px;
    margin-bottom: 20px;
  }
}
</style>
