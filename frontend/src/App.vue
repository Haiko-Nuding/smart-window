<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, RouterView } from 'vue-router'
import './assets/smart-window.css'

const logoUrl = `${import.meta.env.BASE_URL}branding/tofu_smart_window_logo.jpg`
const showLogo = ref(true)
</script>

<template>
  <main class="sw-shell sw-app">
    <header class="sw-hero" :class="{ 'sw-hero-compact': $route.name !== 'dashboard' }">
      <div class="sw-brand">TOFUBOX <span></span> IoT PROJECT</div>
      <img v-if="showLogo" :src="logoUrl" alt="Smart Window Logo" class="sw-logo" @error="showLogo = false" />
      <h1>Smart Window<span>.</span></h1>
      <p>Dein Zuhause. Dein Raumklima.</p>
    </header>
    <RouterView />
    <nav class="sw-tabbar" aria-label="Hauptnavigation">
      <div class="sw-tabbar-inner">
        <RouterLink to="/" class="sw-tab" exact-active-class="sw-tab-active">
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/></svg>
          <span>Dashboard</span>
        </RouterLink>
        <RouterLink to="/3d" class="sw-tab" exact-active-class="sw-tab-active">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 9 5v8l-9 5-9-5V8l9-5ZM3 8l9 5 9-5M12 13v8"/></svg>
          <span>3D View</span>
        </RouterLink>
        <RouterLink to="/alerts" class="sw-tab" exact-active-class="sw-tab-active">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4M3 5l2-2M19 3l2 2"/></svg>
          <span>Warnlogik</span>
        </RouterLink>
      </div>
    </nav>
  </main>
</template>
