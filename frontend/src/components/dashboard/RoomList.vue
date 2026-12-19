<script setup lang="ts">
import type { RoomStatus } from '../../types/api'
import type { Snapshot } from '../../types/monitoring'
import RoomCard from './RoomCard.vue'
defineProps<{
  rooms: RoomStatus[]
  snapshot: Snapshot | null
  monitorError: string
  stale: boolean
}>()
</script>
<template>
  <section class="rooms" aria-label="Räume">
    <RoomCard
      v-for="room in rooms"
      :key="room.id"
      :room="room"
      :monitor="snapshot?.rooms.find((r) => r.room_id === room.id)"
      :enabled="snapshot?.enabled"
      :checked-at="snapshot?.checked_at"
      :monitor-error="monitorError"
      :stale="stale"
    />
  </section>
</template>
<style scoped>
.rooms {
  display: grid;
  gap: 14px;
}

@media (min-width: 640px) {
  .rooms {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }
}
</style>
