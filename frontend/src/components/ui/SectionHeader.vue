<script setup lang="ts">
defineProps<{ eyebrow: string; title: string; titleId?: string }>()
</script>
<template>
  <div class="section-heading">
    <div>
      <p>{{ eyebrow }}</p>
      <h2 :id="titleId">{{ title }}</h2>
    </div>
    <slot />
  </div>
</template>
<style scoped>
.section-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin: 30px 0 16px;
}

p {
  margin: 0 0 4px;
  font-size: 0.65rem;
  font-weight: 800;
  letter-spacing: 0.15em;
  color: var(--sw-green);
}

h2 {
  font-size: clamp(1.4rem, 5vw, 1.9rem);
  margin: 0;
  letter-spacing: -0.035em;
}

@media (min-width: 640px) {
  .section-heading {
    margin-top: 34px;
  }
}
</style>
