<script setup lang="ts">
import { useFloorplan } from '../composables/useFloorplan'
import SectionHeader from '../components/ui/SectionHeader.vue'
import BaseButton from '../components/ui/BaseButton.vue'
import BaseNotice from '../components/ui/BaseNotice.vue'
import LiveSensorCards from '../components/floorplan/LiveSensorCards.vue'
const {
  host,
  model,
  status,
  loading,
  modelError,
  statusError,
  rendererError,
  forceMap,
  lastUpdate,
  unknownWindows,
  refreshModel,
  changeMode,
} = useFloorplan()
</script>
<template>
  <section class="sw-view" aria-labelledby="floorplan-title">
    <SectionHeader
      eyebrow="DIGITAL TWIN"
      title="3D View"
      title-id="floorplan-title"
    >
      <BaseButton :loading="loading" @click="refreshModel">{{
        loading ? 'Lädt …' : 'Modell laden'
      }}</BaseButton>
    </SectionHeader>
    <p class="sw-view-intro">
      Dein Wohnungsmodell aus Home Assistant – mit Fensterzuständen und
      Raumklima.
    </p>
    <BaseNotice v-if="modelError" role="alert"
      >Modellabruf fehlgeschlagen: {{ modelError }}.
      {{ model ? 'Letztes Modell bleibt sichtbar.' : '' }}</BaseNotice
    >
    <BaseNotice v-if="rendererError" role="alert"
      >3D-Renderer: {{ rendererError }}</BaseNotice
    >
    <div class="fp-stage" :class="{ 'fp-hidden': !model || !!rendererError }">
      <div ref="host" class="fp-host"></div>
      <div v-if="unknownWindows" class="fp-unconfirmed" role="status">
        Fensterzustände nicht vollständig bestätigt. Die 3D-Fensterposition ist
        dann keine verlässliche Anzeige.
      </div>
    </div>

    <p v-if="!model && loading" class="sw-view-note">
      Wohnungsmodell wird geladen …
    </p>
    <div v-if="model" class="fp-toolbar">
      <BaseButton @click="changeMode">{{
        forceMap ? '3D View' : '2D View'
      }}</BaseButton>
      <span class="sw-view-note"
        >Modellrevision {{ model.revision }} · Nur Ansicht</span
      >
    </div>
    <BaseNotice v-if="statusError" role="alert"
      >Live-Daten nicht verfügbar: {{ statusError }}</BaseNotice
    >
    <LiveSensorCards v-if="status" :rooms="status.rooms" />
    <p class="sw-view-note">
      Letzter Sensorabruf: {{ lastUpdate }}. Aktualisierung alle 5 Sekunden bei
      geöffneter Ansicht. Die Farblegende im Modell ist keine aktive Warnlogik.
    </p>
  </section>
</template>
<style scoped>
.fp-stage {
  position: relative;
  height: clamp(340px, 60vh, 680px);
  min-width: 0;
  border: 1px solid var(--sw-border);
  border-radius: 20px;
  overflow: hidden;
  background: #f5f7f6;
}
.fp-hidden {
  position: absolute;
  visibility: hidden;
  width: 1px;
  height: 1px;
  overflow: hidden;
}
.fp-host {
  height: 100%;
  width: 100%;
  --primary-background-color: #fff;
  --card-background-color: #fff;
  --secondary-background-color: #f2f2f2;
  --divider-color: #dce4e0;
  --primary-text-color: #202c2b;
  --secondary-text-color: #576461;
  --floorplan-3d-accent: #ff9501;
  --error-color: #963728;
}
.fp-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}
.fp-unconfirmed {
  position: absolute;
  inset: 0 0 auto 0;
  z-index: 10;
  padding: 10px 12px;
  color: #754000;
  background: #fff3e6;
  font-size: 0.78rem;
  pointer-events: none;
}
</style>
