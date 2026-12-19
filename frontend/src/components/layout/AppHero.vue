<script setup lang="ts">
import { ref } from 'vue'
defineProps<{ compact: boolean }>()
const logoUrl = `${import.meta.env.BASE_URL}branding/tofu_smart_window_logo.jpg`
const showLogo = ref(true)
</script>
<template>
  <header class="sw-hero" :class="{ 'sw-hero-compact': compact }">
    <div class="sw-brand">TOFUBOX <span></span> IoT PROJECT</div>
    <img
      v-if="showLogo"
      :src="logoUrl"
      alt="Smart Window Logo"
      class="sw-logo"
      @error="showLogo = false"
    />
    <h1>Smart Window<span>.</span></h1>
    <p>Dein Zuhause. Dein Raumklima.</p>
  </header>
</template>
<style scoped>
.sw-hero {
  text-align: center;
  padding: 10px 0 24px;
}

.sw-brand {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 0.69rem;
  font-weight: 750;
  letter-spacing: 0.15em;
  color: var(--sw-muted);
  text-transform: uppercase;
}

.sw-brand span {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--sw-orange);
}

.sw-logo {
  display: block;
  width: clamp(150px, 55vw, 210px);
  max-width: 100%;
  height: auto;
  margin: 18px auto 10px;
  object-fit: contain;
}

.sw-hero h1 {
  margin: 10px 0 4px;
  font-size: clamp(2rem, 8vw, 3rem);
  line-height: 1.08;
  letter-spacing: -0.055em;
  font-weight: 800;
}

.sw-hero h1 span {
  color: var(--sw-burnt);
}

.sw-hero p {
  margin: 10px 0 0;
  color: var(--sw-muted);
  font-size: 0.92rem;
}

.sw-hero-compact .sw-logo {
  width: 88px;
  margin-block: 10px 6px;
}

.sw-hero-compact h1 {
  font-size: clamp(1.55rem, 5vw, 2rem);
}

.sw-hero-compact p {
  margin-top: 6px;
}

@media (min-width: 640px) {
  .sw-logo {
    width: clamp(220px, 30vw, 300px);
  }

  .sw-hero {
    padding-bottom: 32px;
  }
}
</style>
