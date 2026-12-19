<script setup lang="ts">
import type { Snapshot } from '../../types/monitoring'
import { formatStamp } from '../../utils/format'
import { f7List, f7ListItem, f7BlockFooter } from 'framework7-vue'
import NativeToggle from '../ui/NativeToggle.vue'
import NativeSectionTitle from '../ui/NativeSectionTitle.vue'

defineProps<{
  snapshot: Snapshot | null
  monitorError: string
  acting: boolean
}>()
const emit = defineEmits<{ override: [id: string, enabled: boolean] }>()
</script>

<template>
  <section aria-label="Nachtausnahmen">
    <NativeSectionTitle
      title="Nachtausnahmen"
      help="Fenster für diese Nacht erlauben. Die Geräteüberwachung bleibt bei aktivierter Überwachung eingeschaltet."
    />
    <f7List v-if="snapshot?.rooms.length" strong inset dividers-ios :aria-busy="acting">
      <f7ListItem
        v-for="room in snapshot.rooms"
        :key="room.room_id"
        :title="room.name"
        :footer="
          room.override_active
            ? 'Erlaubt bis ' + formatStamp(room.suppressed_until)
            : 'Keine Nachtausnahme'
        "
      >
        <template #after>
          <NativeToggle
            :model-value="room.override_active"
            :label="room.name + ': Nachtausnahme'"
            :disabled="acting || !!monitorError"
            @update:model-value="emit('override', room.room_id, $event)"
          />
        </template>
      </f7ListItem>
    </f7List>
    <f7BlockFooter v-else>Keine Raumdaten verfügbar.</f7BlockFooter>
  </section>
</template>
