<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, watch } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import { f7App, f7View, f7Page, f7ready, f7 } from 'framework7-vue'
import AppHero from './components/layout/AppHero.vue'
import AppNavigation from './components/layout/AppNavigation.vue'
import { provideAppMonitoring } from './composables/useAppMonitoring'
import { provideAppSettings } from './composables/useSettings'
import './assets/smart-window.css'
import './assets/framework7-theme.css'

const route = useRoute()
const { active, snapshot, monitorError, refresh } = provideAppMonitoring()
const preferences = provideAppSettings(refresh)
const unread = computed(() => active.value.filter((event) => !event.acknowledged_at).length)
const seen = new Set<string>()
let initialized = false
let disposed = false
let closeNotification: (() => void) | undefined

watch([snapshot, monitorError], ([value, error]) => {
  if (!value || error) return
  const fresh = active.value.filter((e) => !e.acknowledged_at && !seen.has(e.id))
  for (const event of active.value) seen.add(event.id)
  if (!initialized) {
    initialized = true
    return
  }
  if (!fresh.length) return
  f7ready(() => {
    if (disposed) return
    closeNotification?.()
    // Only trusted constant strings and a numeric count are passed to F7 HTML rendering.
    const notification = f7.notification.create({
      title: 'Smart Window',
      subtitle: fresh.length === 1 ? 'Neue Meldung' : `${fresh.length} neue Meldungen`,
      text: 'Öffne die Warnlogik, um deine Meldungen zu prüfen.',
      closeTimeout: 5000,
      closeButton: true,
      on: {
        closed(instance) {
          if (closeNotification === close) closeNotification = undefined
          f7.notification.destroy(instance.el)
        },
      },
    })
    const close = () => notification.close(false)
    closeNotification = close
    notification.open()
  })
})

// A short confirmation is visible even when the user has switched tabs.
watch(preferences.saving, (saving, wasSaving) => {
  if (saving || !wasSaving) return
  const text = preferences.saveError.value
    ? 'Einstellungen nicht bestätigt. Bitte Warnlogik prüfen.'
    : preferences.pending.value
      ? ''
      : 'Einstellungen gespeichert'
  if (!text) return
  f7ready(() => {
    if (disposed) return
    f7.toast.create({ text, position: 'bottom', closeTimeout: 2200, destroyOnClose: true }).open()
  })
})

watch(
  () => route.name,
  async () => {
    await nextTick()
    document.querySelector('.sw-native-page > .page-content')?.scrollTo(0, 0)
  },
)
onBeforeUnmount(() => {
  disposed = true
  closeNotification?.()
})
</script>

<template>
  <f7App name="Smart Window" theme="ios" :dark-mode="false" :colors="{ primary: '#216356' }">
    <f7View main :router="false">
      <f7Page
        no-navbar
        class="sw-native-page"
        :class="{ 'sw-alert-page': route.name === 'alerts' }"
      >
        <template #fixed>
          <AppNavigation :count="unread" :stale="!!monitorError || !snapshot" />
        </template>
        <main class="app-shell" :class="{ 'alerts-shell': route.name === 'alerts' }">
          <AppHero v-if="route.name === 'dashboard'" :compact="false" />
          <h1 v-else-if="route.name === 'alerts'" class="alerts-page-title">Warnlogik</h1>
          <RouterView />
        </main>
      </f7Page>
    </f7View>
  </f7App>
</template>

<style scoped>
.app-shell {
  max-width: 1040px;
  margin-inline: auto;
  padding: 16px 16px 24px;
}

.app-shell.alerts-shell {
  max-width: 700px;
  padding: 0 0 20px;
}

.alerts-page-title {
  margin: 16px 16px 8px;
  font-size: 30px;
  line-height: 1.2;
  color: var(--sw-ink);
}

@media (min-width: 640px) {
  .app-shell:not(.alerts-shell) {
    padding: 24px 28px;
  }
}
</style>
