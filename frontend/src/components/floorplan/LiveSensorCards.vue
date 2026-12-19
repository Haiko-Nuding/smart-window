<script setup lang="ts">
import type { RoomStatus } from '../../types/api'
import BaseCard from '../ui/BaseCard.vue'
import WindowBadge from '../ui/WindowBadge.vue'
import { formatValue } from '../../utils/format'
defineProps<{ rooms: RoomStatus[] }>()
</script>
<template>
  <div class="live" aria-label="Live-Sensorzustände">
    <BaseCard
      v-for="room in rooms"
      :key="room.id"
      variant="compact"
      class="room"
    >
      <strong>{{ room.name }}</strong>
      <WindowBadge :state="room.window" plain />
      <small
        >{{
          room.temperature_c === null
            ? '—'
            : formatValue(room.temperature_c) + ' °C'
        }}
        ·
        {{
          room.humidity_percent === null
            ? '—'
            : formatValue(room.humidity_percent) + ' %'
        }}</small
      >
    </BaseCard>
  </div>
</template>
<style scoped>
.live {
  display: grid;
  grid-template-columns: 1fr;
  gap: 10px;
  margin-block: 12px;
}
.room {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 6px;
  font-size: 0.9rem;
}
.room small {
  grid-column: 1 / -1;
  color: var(--sw-muted);
}
@media (min-width: 640px) {
  .live {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
