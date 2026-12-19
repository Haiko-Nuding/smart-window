<script setup lang="ts">
import { computed, onBeforeUnmount, watch } from 'vue'
import { f7App, f7View, f7Page, f7ready, f7 } from 'framework7-vue'
import ContextTabs from './components/layout/ContextTabs.vue'
import ContextSwitcher from './components/layout/ContextSwitcher.vue'
import AppNavigation from './components/layout/AppNavigation.vue'
import { provideAppMonitoring } from './composables/useAppMonitoring'
import { provideAppSettings } from './composables/useSettings'
import { useAppContext } from './composables/useAppContext'
import './assets/smart-window.css'
import './assets/framework7-theme.css'

const { activeContext, switchContext } = useAppContext()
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

onBeforeUnmount(() => {
  disposed = true
  closeNotification?.()
})
</script>

<template>
  <f7App name="Smart Window" theme="ios" :dark-mode="false" :colors="{ primary: '#216356' }">
    <f7View main :router="false">
      <f7Page no-navbar :page-content="false" class="sw-native-page">
        <template #fixed>
          <AppNavigation
            :context="activeContext"
            :count="unread"
            :stale="!!monitorError || !snapshot"
          />
          <ContextSwitcher :active-context="activeContext" @select="switchContext" />
        </template>
        <ContextTabs :key="activeContext" :context="activeContext" />
      </f7Page>
    </f7View>
  </f7App>
</template>
