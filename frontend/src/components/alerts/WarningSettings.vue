<script setup lang="ts">
import { useSettings } from '../../composables/useSettings'
import BaseButton from '../ui/BaseButton.vue'
import BaseCard from '../ui/BaseCard.vue'
import BaseNotice from '../ui/BaseNotice.vue'
import BaseInput from '../ui/BaseInput.vue'
import BaseSwitch from '../ui/BaseSwitch.vue'
const emit = defineEmits<{ saved: [] }>()
const { settings, dirty, busy, error, success, validation, request, reset } =
  useSettings(() => emit('saved'))
</script>
<template>
  <section aria-label="Warneinstellungen">
    <BaseNotice v-if="error" role="alert">{{ error }}</BaseNotice>
    <p v-if="busy && !settings" role="status">Einstellungen werden geladen …</p>
    <BaseButton v-if="!settings && !busy" @click="request('GET')"
      >Erneut laden</BaseButton
    >
    <form v-if="settings" @submit.prevent="request('PUT')">
      <fieldset class="settings-fields" :disabled="busy">
        <BaseCard tone="neutral">
          <BaseSwitch
            v-model="settings.enabled"
            label="Überwachung"
            :description="settings.enabled ? 'Aktiviert' : 'Deaktiviert'"
          />
          <p class="sw-hint">
            Änderungen werden nach dem Speichern beim nächsten Monitoring-Zyklus
            übernommen.
          </p>
        </BaseCard>
        <h3 class="sw-subtitle">Einstellungen</h3>
        <div class="sw-card-grid">
          <BaseCard>
            <BaseSwitch
              v-model="settings.evening_enabled"
              label="Abendliche Erinnerung"
            />
            <p class="sw-hint">Erinnerung bei geöffnetem Fenster.</p>
            <BaseInput
              label="Uhrzeit"
              v-model="settings.reminder_time"
              type="time"
              required
              step="60"
            />
          </BaseCard>
          <BaseCard>
            <h3 class="warning-title">Normale Temperaturwarnung</h3>
            <p class="sw-hint">
              Fenster offen und Temperatur unter dem Grenzwert.
            </p>
            <BaseInput
              label="Temperaturgrenze (°C)"
              v-model="settings.normal_temperature_c"
              type="number"
              :min="5"
              :max="35"
              step="any"
              required
            />
            <BaseInput
              label="Wartezeit (Sekunden)"
              v-model="settings.normal_delay_seconds"
              type="number"
              :min="5"
              :max="3600"
              step="1"
              required
            />
          </BaseCard>
          <BaseCard>
            <h3 class="critical-title">Kritische Temperaturwarnung</h3>
            <p class="sw-hint">Eskalation bei tieferer Raumtemperatur.</p>
            <BaseInput
              label="Temperaturgrenze (°C)"
              v-model="settings.critical_temperature_c"
              type="number"
              :min="0"
              :max="34"
              step="any"
              required
            />
            <BaseInput
              label="Wartezeit (Sekunden)"
              v-model="settings.critical_delay_seconds"
              type="number"
              :min="5"
              :max="3600"
              step="1"
              required
            />
          </BaseCard>
          <BaseCard>
            <h3>Geräteüberwachung</h3>
            <p class="sw-hint">
              Wartezeit bis zur Meldung eines Sensorausfalls.
            </p>
            <BaseInput
              label="Ausfallzeit (Sekunden)"
              v-model="settings.outage_delay_seconds"
              type="number"
              :min="5"
              :max="3600"
              step="1"
              required
            />
            <BaseInput
              label="Hysterese (°C)"
              v-model="settings.hysteresis_c"
              type="number"
              :min="0.01"
              :max="5"
              step="any"
              required
            />
            <p class="sw-hint">
              Temperaturanstieg über die normale Grenze vor automatischer
              Rücksetzung.
            </p>
          </BaseCard>
          <BaseCard>
            <h3>Nachtausnahme</h3>
            <p class="sw-hint">
              Standard-Endzeit für neue Ausnahmen pro Raum. Bestehende Ausnahmen
              bleiben unverändert.
            </p>
            <BaseInput
              label="Ende der Ausnahme"
              v-model="settings.override_end_time"
              type="time"
              step="60"
              required
            />
          </BaseCard>
        </div>
        <p v-if="validation" class="validation" role="status">
          {{ validation }}
        </p>
        <p v-if="success && !dirty" class="success" role="status">
          {{ success }}
        </p>
        <p v-if="dirty" class="sw-hint" role="status">
          Ungespeicherte Änderungen
        </p>
        <div class="actions">
          <BaseButton
            type="submit"
            variant="primary"
            :disabled="!dirty || !!validation || busy"
            >{{
              busy ? 'Bitte warten …' : 'Einstellungen speichern'
            }}</BaseButton
          ><BaseButton :disabled="!dirty || busy" @click="reset"
            >Änderungen verwerfen</BaseButton
          >
        </div>
      </fieldset>
    </form>

    <p class="sw-view-note">
      Uhrzeiten gelten für Europe/Zurich. Änderungen werden erst beim Speichern
      übernommen.
    </p>
  </section>
</template>
<style scoped>
.settings-fields {
  border: 0;
  padding: 0;
  margin: 0;
  min-width: 0;
}
.settings-fields:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}
.warning-title {
  color: var(--sw-unknown);
}
.critical-title,
.validation {
  color: var(--sw-closed);
}
.success {
  color: var(--sw-open);
}
.actions {
  display: grid;
  gap: 10px;
  margin-top: 18px;
}
@media (min-width: 640px) {
  .actions {
    grid-template-columns: 1fr 1fr;
  }
}
</style>
