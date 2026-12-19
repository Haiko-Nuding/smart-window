<script setup lang="ts" generic="T extends string | number">
import { f7ListItem } from 'framework7-vue'

const props = defineProps<{
  label: string
  accessibleLabel?: string
  type: 'number' | 'time'
  min?: number
  max?: number
  step?: string
}>()
const model = defineModel<T>({ required: true })

function update(event: Event) {
  const input = event.target as HTMLInputElement
  model.value = (props.type === 'number' ? input.valueAsNumber : input.value) as T
}
</script>

<template>
  <f7ListItem :title="label" class="native-setting">
    <template #after>
      <input
        class="setting-input"
        :aria-label="accessibleLabel || label"
        :type="type"
        lang="de-CH"
        :value="typeof model === 'number' && !Number.isFinite(model) ? '' : model"
        :min="min"
        :max="max"
        :step="step"
        :inputmode="type === 'number' ? (step === '1' ? 'numeric' : 'decimal') : undefined"
        required
        @input="update"
      />
    </template>
  </f7ListItem>
</template>

<style scoped>
.native-setting :deep(.item-title) {
  white-space: normal;
}

.native-setting .setting-input {
  width: 102px;
  min-width: 0;
  min-height: 44px;
  border: 0;
  padding: 4px 2px;
  color: var(--sw-green);
  background: transparent;
  font: inherit;
  font-size: 16px;
  font-weight: 650;
  text-align: right;
  appearance: none;
}

.native-setting .setting-input[type='time'] {
  width: 116px;
}

.native-setting .setting-input[type='number'] {
  appearance: textfield;
}

.setting-input:focus-visible {
  outline: 2px solid var(--sw-green);
  outline-offset: -2px;
  border-radius: 6px;
}
</style>
