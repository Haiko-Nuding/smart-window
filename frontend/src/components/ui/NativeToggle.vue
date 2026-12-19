<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { f7Toggle } from 'framework7-vue'

const props = defineProps<{
  label: string
  disabled?: boolean
}>()
const checked = defineModel<boolean>({ required: true })
const host = ref<HTMLElement | null>(null)

function labelInput() {
  const input = host.value?.querySelector('input')
  input?.setAttribute('aria-label', props.label)
  input?.setAttribute('role', 'switch')
}

onMounted(labelInput)
watch(() => props.label, labelInput)

function change(event: Event) {
  const input = event.target as HTMLInputElement
  checked.value = input.checked
  // The parent owns the state. Restore the confirmed state until a successful update.
  input.checked = checked.value
}
</script>

<template>
  <span ref="host" class="native-toggle">
    <f7Toggle :init="false" :checked="checked" :disabled="disabled" @change="change" />
  </span>
</template>

<style scoped>
.native-toggle {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
}

.native-toggle :deep(.toggle input[type='checkbox']) {
  display: block;
  position: absolute;
  inset: -8px 0;
  width: 100%;
  height: 44px;
  opacity: 0;
  z-index: 3;
  margin: 0;
  cursor: pointer;
}

.native-toggle :deep(input:focus-visible + .toggle-icon) {
  outline: 2px solid var(--sw-green);
  outline-offset: 3px;
}
</style>
