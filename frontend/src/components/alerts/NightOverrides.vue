<script setup lang="ts">
import type { Snapshot } from '../../types/monitoring'
import { formatStamp } from '../../utils/format'
import BaseCard from '../ui/BaseCard.vue'
import BaseButton from '../ui/BaseButton.vue'
defineProps<{
  snapshot: Snapshot | null
  monitorError: string
  acting: boolean
}>()
const emit = defineEmits<{ override: [id: string, enabled: boolean] }>()
</script>
<template>
  <section aria-label="Nachtausnahmen">
    <h3 class="sw-subtitle">Nachtausnahmen</h3>
    <div v-if="snapshot" class="sw-card-grid">
      <BaseCard v-for="room in snapshot.rooms" :key="room.room_id">
        <h3>{{ room.name }}</h3>
        <p class="sw-hint">
          {{
            room.override_active
              ? 'Erlaubt bis ' + formatStamp(room.suppressed_until)
              : 'Keine Nachtausnahme'
          }}
        </p>
        <p class="sw-hint">
          Geräteüberwachung bleibt bei aktivierter Überwachung eingeschaltet.
        </p>
        <BaseButton
          class="event-action"
          :disabled="acting || !!monitorError"
          @click="emit('override', room.room_id, !room.override_active)"
          >{{
            room.override_active
              ? 'Ausnahme beenden'
              : 'Für diese Nacht erlauben'
          }}</BaseButton
        >
      </BaseCard>
    </div>
  </section>
</template>
<style scoped>
.event-action {
  margin-top: 12px;
}
</style>
