<script setup lang="ts">
import { ref, useId } from 'vue'

defineProps<{
  title: string
  help?: string
}>()

const expanded = ref(false)
const helpId = useId()
</script>

<template>
  <div class="native-section-title">
    <div class="title-row">
      <h2>{{ title }}</h2>
      <button
        v-if="help"
        type="button"
        class="info-button"
        :aria-label="'Informationen: ' + title"
        :aria-expanded="expanded"
        :aria-controls="helpId"
        @click="expanded = !expanded"
      >
        <svg
          viewBox="0 0 24 24"
          width="19"
          height="19"
          fill="none"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5" />
          <path d="M12 7.5h.01" />
        </svg>
      </button>
    </div>
    <p v-if="help" v-show="expanded" :id="helpId" class="section-help">{{ help }}</p>
  </div>
</template>

<style scoped>
.native-section-title {
  margin: 14px 16px 2px;
}

.title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 44px;
}

.title-row h2 {
  margin: 0;
  color: var(--sw-ink);
  font-size: 15px;
  font-weight: 700;
  line-height: 1.35;
  letter-spacing: 0;
  overflow-wrap: anywhere;
}

.info-button {
  display: grid;
  flex: 0 0 44px;
  place-items: center;
  width: 44px;
  height: 44px;
  margin-inline-end: -10px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--sw-green);
  cursor: pointer;
}

.info-button[aria-expanded='true'] {
  background: var(--sw-mint);
}

.section-help {
  margin: 0 0 10px;
  padding: 0 0 2px;
  color: var(--sw-muted);
  font-size: 0.85rem;
  line-height: 1.5;
}
</style>
