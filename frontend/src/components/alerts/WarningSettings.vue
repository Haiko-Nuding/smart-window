<script setup lang="ts">
import { useSettings } from '../../composables/useSettings'
import BaseButton from '../ui/BaseButton.vue'
import BaseCard from '../ui/BaseCard.vue'
import BaseNotice from '../ui/BaseNotice.vue'
import BaseInput from '../ui/BaseInput.vue'
import BaseSwitch from '../ui/BaseSwitch.vue'
import NativeToggle from '../ui/NativeToggle.vue'
import { f7List, f7ListItem, f7BlockTitle, f7BlockFooter } from 'framework7-vue'
const emit = defineEmits<{ saved: [] }>()
const { settings, dirty, busy, error, success, validation, request, reset } = useSettings(() =>
  emit('saved'),
)
</script>
<template>
  <section aria-label="Warneinstellungen">
    <BaseNotice v-if="error" role="alert">{{ error }}</BaseNotice>
    <p v-if="busy && !settings" role="status">Einstellungen werden geladen …</p>
    <BaseButton v-if="!settings && !busy" @click="request('GET')">Erneut laden</BaseButton>
    <form v-if="settings" @submit.prevent="request('PUT')">
      <fieldset class="settings-fields" :disabled="busy">
        <f7BlockTitle>Überwachung</f7BlockTitle>
        <f7List strong inset dividers-ios>
          <f7ListItem
            title="Fensterüberwachung"
            :footer="settings.enabled ? 'Aktiviert' : 'Deaktiviert'"
          >
            <template #after>
              <NativeToggle v-model="settings.enabled" label="Überwachung" :disabled="busy" />
            </template>
          </f7ListItem>
        </f7List>
        <f7BlockFooter
          >Änderungen werden mit „Einstellungen speichern“ beim nächsten Monitoring-Zyklus
          übernommen.</f7BlockFooter
        >
        <f7BlockTitle>Einstellungen</f7BlockTitle>
        <div class="sw-card-grid settings-content">
          <BaseCard>
            <BaseSwitch v-model="settings.evening_enabled" label="Abendliche Erinnerung" />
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
            <p class="sw-hint">Fenster offen und Temperatur unter dem Grenzwert.</p>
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
            <p class="sw-hint">Wartezeit bis zur Meldung eines Sensorausfalls.</p>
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
              Temperaturanstieg über die normale Grenze vor automatischer Rücksetzung.
            </p>
          </BaseCard>
          <BaseCard>
            <h3>Nachtausnahme</h3>
            <p class="sw-hint">
              Standard-Endzeit für neue Ausnahmen pro Raum. Bestehende Ausnahmen bleiben
              unverändert.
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
        <p v-if="dirty" class="sw-hint" role="status">Ungespeicherte Änderungen</p>
        <div class="actions">
          <BaseButton type="submit" variant="primary" :disabled="!dirty || !!validation || busy">{{
            busy ? 'Bitte warten …' : 'Einstellungen speichern'
          }}</BaseButton><BaseButton :disabled="!dirty || busy" @click="reset"
            >Änderungen verwerfen</BaseButton
          >
        </div>
      </fieldset>
    </form>

    <p class="sw-view-note settings-note">
      Uhrzeiten gelten für Europe/Zurich. Änderungen werden erst beim Speichern übernommen.
    </p>
  </section>
</template>
<style scoped>
.settings-content,
.settings-note,
.actions,
.validation,
.success,
.settings-fields > .sw-hint {
  margin-inline: 16px;
}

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
