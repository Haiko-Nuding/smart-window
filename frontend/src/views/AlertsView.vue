<script setup lang="ts">
const features = [
  { id: 'reminder', name: 'Fenstererinnerung', description: 'Abendliche Erinnerung bei geöffneten Fenstern.' },
  { id: 'temperature', name: 'Temperaturwarnung', description: 'Normale und kritische Temperaturgrenzen.' },
  { id: 'device', name: 'Geräteüberwachung', description: 'Erkennung fehlender oder nicht erreichbarer Sensoren.' },
  { id: 'push', name: 'Benachrichtigungen', description: 'Web Push und Zustellstatus.' },
]
</script>

<template>
  <section class="sw-view" aria-labelledby="alerts-title">
    <div class="sw-section-heading">
      <div><p class="sw-eyebrow">ÜBERWACHUNG</p><h2 id="alerts-title">Warnlogik</h2></div>
    </div>
    <p class="sw-view-intro">Hier verwalten wir später die Warnregeln und Benachrichtigungen.</p>
    <div class="sw-alert-list">
      <article v-for="feature in features" :key="feature.id" class="sw-feature">
        <div class="sw-feature-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path v-if="feature.id === 'reminder'" d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"/>
            <path v-else-if="feature.id === 'temperature'" d="M9 14V5a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0ZM12 9v8"/>
            <path v-else-if="feature.id === 'device'" d="M3 9a15 15 0 0 1 18 0M6 13a10 10 0 0 1 12 0M9 17a5 5 0 0 1 6 0M12 21h.01M3 3l18 18"/>
            <path v-else d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>
          </svg>
        </div>
        <div><h3>{{ feature.name }}</h3><p>{{ feature.description }}</p><span class="sw-view-note">Noch nicht implementiert</span></div>
      </article>
    </div>
    <p class="sw-view-note">Es sind noch keine Warnregeln oder Push-Benachrichtigungen aktiv.</p>
  </section>
</template>
