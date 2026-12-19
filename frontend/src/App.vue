<script setup lang="ts">
import { RouterView, useRoute } from 'vue-router'
import AppHero from './components/layout/AppHero.vue'
import AppNavigation from './components/layout/AppNavigation.vue'
import './assets/smart-window.css'
const route = useRoute()
</script>
<template>
  <main class="app-shell">
    <AppHero :compact="route.name !== 'dashboard'" />
    <RouterView />
    <AppNavigation />
  </main>
</template>
<style scoped>
.app-shell {
  max-width: 1040px;
  margin-inline: auto;
  padding: 20px 16px calc(110px + env(safe-area-inset-bottom, 0px));
}

@media (max-width: 340px) {
  .app-shell {
    padding-inline: 12px;
  }
}

@media (min-width: 640px) {
  .app-shell {
    padding-inline: 28px;
    padding-top: 32px;
  }
}
</style>
