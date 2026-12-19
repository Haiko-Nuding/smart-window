<script setup lang="ts">
withDefaults(
  defineProps<{
    variant?: 'outline' | 'primary'
    type?: 'button' | 'submit' | 'reset'
    disabled?: boolean
    loading?: boolean
    compact?: boolean
  }>(),
  { variant: 'outline', type: 'button' },
)
</script>

<template>
  <button
    :type="type"
    class="sw-button"
    :class="[variant, { compact }]"
    :disabled="disabled || loading"
    :aria-busy="loading || undefined"
  >
    <span v-if="$slots.icon" class="button-icon" :class="{ spinning: loading }" aria-hidden="true"
      ><slot name="icon"
    /></span>
    <span class="button-label"><slot /></span>
  </button>
</template>

<style scoped>
.sw-button {
  display: inline-flex;
  width: auto;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-height: 44px;
  padding: 9px 12px;
  border: 1px solid var(--sw-copper);
  border-radius: var(--sw-radius-button);
  background: var(--sw-surface);
  color: var(--sw-burnt);
  font-size: 0.78rem;
  font-weight: 700;
  cursor: pointer;
}

.sw-button.primary {
  min-height: 48px;
  padding: 12px;
  border-color: var(--sw-burnt);
  background: var(--sw-burnt);
  color: white;
  font-size: 1rem;
  font-weight: 750;
}

.sw-button:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.button-icon {
  display: flex;
  width: 19px;
  height: 19px;
  flex-shrink: 0;
}

.button-icon :deep(svg) {
  width: 100%;
  height: 100%;
}

.spinning {
  animation: rotate 1s linear infinite;
}

@keyframes rotate {
  to {
    transform: rotate(360deg);
  }
}

@media (hover: hover) {
  .sw-button.outline:hover:not(:disabled) {
    background: var(--sw-warm);
  }

  .sw-button.primary:hover:not(:disabled) {
    background: var(--sw-copper);
  }
}

@media (prefers-reduced-motion: reduce) {
  .spinning {
    animation: none;
  }
}

@media (max-width: 340px) {
  .sw-button {
    padding-inline: 9px;
  }

  .compact .button-label {
    display: none;
  }
}
</style>
