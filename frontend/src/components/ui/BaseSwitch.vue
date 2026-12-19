<script setup lang="ts">
defineProps<{ label: string; description?: string }>()
const model = defineModel<boolean>({ required: true })
</script>
<template>
  <label class="toggle-row">
    <span
      ><strong>{{ label }}</strong
      ><small v-if="description">{{ description }}</small></span
    >
    <input v-model="model" type="checkbox" role="switch" />
  </label>
</template>
<style scoped>
.toggle-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 44px;
}

.toggle-row small {
  display: block;
  font-size: 0.78rem;
  color: var(--sw-muted);
}

.toggle-row input {
  appearance: none;
  width: 48px;
  height: 28px;
  border: 1px solid #899590;
  border-radius: 20px;
  background: #e3e6e5;
  position: relative;
  flex: 0 0 48px;
  cursor: pointer;
}

.toggle-row input::before {
  content: '';
  position: absolute;
  width: 20px;
  height: 20px;
  top: 3px;
  left: 3px;
  border-radius: 50%;
  background: var(--sw-surface);
  box-shadow: 0 1px 3px #0003;
}

.toggle-row input:checked {
  background: var(--sw-mint);
  border-color: var(--sw-green);
}

.toggle-row input:checked::before {
  transform: translateX(20px);
  background: var(--sw-green);
}

.toggle-row input:focus-visible {
  outline: 3px solid var(--sw-green);
  outline-offset: 2px;
}
</style>
