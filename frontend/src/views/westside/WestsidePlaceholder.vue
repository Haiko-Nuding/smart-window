<script setup lang="ts">
defineProps<{ title: string }>()
</script>

<template>
  <section class="westside-placeholder">
    <h1>Westside<span>.</span></h1>
    <h2>{{ title }}</h2>
    <p>In progress</p>
  </section>
</template>

<style scoped>
.westside-placeholder {
  display: flex;
  min-height: 60vh;
  flex-direction: column;
  align-items: center;
  padding: clamp(80px, 15vh, 150px) 8px 32px;
  text-align: center;
}

.westside-placeholder h1 {
  margin: 0;
  font-size: clamp(2rem, 6vw, 2.8rem);
  line-height: 1.1;
}

.westside-placeholder h1 span {
  color: var(--sw-copper);
}

.westside-placeholder h2 {
  margin: 12px 0 0;
  color: var(--sw-muted);
  font-size: 1.05rem;
  font-weight: 650;
}

.westside-placeholder p {
  margin: 24px 0 0;
  padding: 6px 14px;
  border: 1px solid var(--sw-border);
  border-radius: 999px;
  background: var(--sw-metric-bg);
  color: var(--sw-muted);
  font-size: 0.8rem;
}
</style>
