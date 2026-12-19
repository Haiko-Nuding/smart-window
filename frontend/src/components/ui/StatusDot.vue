<script setup lang="ts">
defineProps<{
  status:
    | 'pending'
    | 'online'
    | 'unconfirmed'
    | 'complete'
    | 'partial'
    | 'unavailable'
}>()
</script>
<template>
  <span class="dot" :class="status" aria-hidden="true"></span>
</template>
<style scoped>
.dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  flex: 0 0 8px;
  border-radius: 50%;
  background: #8c9692;
}
.dot.online,
.dot.complete {
  background: var(--sw-green);
}
.dot.partial {
  background: var(--sw-orange);
}
.dot.unconfirmed,
.dot.unavailable {
  background: var(--sw-error);
}
</style>
