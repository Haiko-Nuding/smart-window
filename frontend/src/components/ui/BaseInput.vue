<script setup lang="ts" generic="T extends string | number">
const props = defineProps<{
  label: string
  type: 'number' | 'time'
  min?: number
  max?: number
  step?: string
  required?: boolean
}>()
const model = defineModel<T>({ required: true })
function update(event: Event) {
  const input = event.target as HTMLInputElement
  model.value = (
    props.type === 'number' ? input.valueAsNumber : input.value
  ) as T
}
</script>
<template>
  <label class="field">
    {{ label }}
    <input
      :type="type"
      :value="typeof model === 'number' && !Number.isFinite(model) ? '' : model"
      :min="min"
      :max="max"
      :step="step"
      :required="required"
      @input="update"
    />
  </label>
</template>
<style scoped>
.field {
  display: grid;
  gap: 6px;
  margin-top: 14px;
  color: var(--sw-muted);
  font-size: 0.86rem;
  font-weight: 650;
}
.field input {
  width: 100%;
  min-width: 0;
  min-height: 46px;
  border: 1px solid var(--sw-border);
  border-radius: var(--sw-radius-input);
  padding: 10px;
  background: var(--sw-surface);
  color: var(--sw-ink);
  font: inherit;
  font-size: 1rem;
}
.field input:focus-visible {
  outline: 3px solid var(--sw-green);
  outline-offset: 2px;
}
</style>
