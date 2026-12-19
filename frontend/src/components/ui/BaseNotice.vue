<script setup lang="ts">
withDefaults(defineProps<{ role?: 'alert' | 'status' }>(), { role: 'status' })
</script>
<template>
  <div class="notice" :role="role"><slot /></div>
</template>
<style scoped>
.notice {
  border: 1px solid #edc7a1;
  background: var(--sw-warm);
  color: #813700;
  border-radius: 14px;
  padding: 15px;
  margin-bottom: 16px;
  font-size: 0.85rem;
}

.notice :slotted(p) {
  margin: 6px 0 0;
  line-height: 1.5;
}
</style>
