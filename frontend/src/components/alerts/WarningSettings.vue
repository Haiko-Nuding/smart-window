<script setup lang="ts">
import { useSettings } from '../../composables/useSettings'
import BaseButton from '../ui/BaseButton.vue'
import BaseNotice from '../ui/BaseNotice.vue'
import NativeSettingInput from '../ui/NativeSettingInput.vue'
import NativeToggle from '../ui/NativeToggle.vue'
import NativeSectionTitle from '../ui/NativeSectionTitle.vue'
import { f7List, f7ListItem, f7BlockFooter } from 'framework7-vue'

const {
  settings,
  dirty,
  loading,
  saving,
  loadError,
  saveError,
  uncertain,
  validation,
  load,
  save,
  resetDraft,
} = useSettings()
</script>

<template>
  <section class="warning-settings" aria-label="Warneinstellungen">
    <NativeSectionTitle
      title="Überwachung"
      help="Änderungen werden automatisch gespeichert und im nächsten Monitoring-Zyklus übernommen."
    />
    <BaseNotice v-if="loadError" role="alert">{{ loadError }}</BaseNotice>
    <f7BlockFooter v-if="loading && !settings" role="status"
      >Einstellungen werden geladen …</f7BlockFooter
    >
    <div v-if="loadError && !settings && !loading" class="settings-actions">
      <BaseButton @click="load">Erneut laden</BaseButton>
    </div>
    <form v-if="settings" @submit.prevent>
      <f7List strong inset dividers-ios>
        <f7ListItem
          title="Fensterüberwachung"
          :footer="settings.enabled ? 'Aktiviert' : 'Deaktiviert'"
        >
          <template #after>
            <NativeToggle v-model="settings.enabled" label="Überwachung" />
          </template>
        </f7ListItem>
      </f7List>

      <NativeSectionTitle
        title="Einstellungen · Abendliche Erinnerung"
        help="Erinnert bei geöffnetem Fenster. Uhrzeiten gelten für Europe/Zurich."
      />
      <f7List strong inset dividers-ios>
        <template #list>
          <f7ListItem
            title="Erinnerung"
            :footer="settings.evening_enabled ? 'Aktiviert' : 'Deaktiviert'"
          >
            <template #after>
              <NativeToggle v-model="settings.evening_enabled" label="Abendliche Erinnerung" />
            </template>
          </f7ListItem>
          <NativeSettingInput
            v-model="settings.reminder_time"
            label="Uhrzeit"
            accessible-label="Uhrzeit der Erinnerung"
            type="time"
            step="60"
          />
        </template>
      </f7List>

      <NativeSectionTitle
        title="Normale Temperaturwarnung"
        help="Fenster offen und Temperatur unter dem Grenzwert. Änderungen an Temperaturregeln setzen laufende Temperaturwarnphasen zurück."
      />
      <f7List strong inset dividers-ios>
        <template #list>
          <NativeSettingInput
            v-model="settings.normal_temperature_c"
            label="Temperaturgrenze (°C)"
            accessible-label="Normale Temperaturgrenze (°C)"
            type="number"
            :min="5"
            :max="35"
            step="any"
          />
          <NativeSettingInput
            v-model="settings.normal_delay_seconds"
            label="Wartezeit (s)"
            accessible-label="Normale Wartezeit (Sekunden)"
            type="number"
            :min="5"
            :max="3600"
            step="1"
          />
        </template>
      </f7List>

      <NativeSectionTitle
        title="Kritische Temperaturwarnung"
        help="Eskalation bei tieferer Raumtemperatur. Änderungen an Temperaturregeln setzen laufende Temperaturwarnphasen zurück."
      />
      <f7List strong inset dividers-ios>
        <template #list>
          <NativeSettingInput
            v-model="settings.critical_temperature_c"
            label="Temperaturgrenze (°C)"
            accessible-label="Kritische Temperaturgrenze (°C)"
            type="number"
            :min="0"
            :max="34"
            step="any"
          />
          <NativeSettingInput
            v-model="settings.critical_delay_seconds"
            label="Wartezeit (s)"
            accessible-label="Kritische Wartezeit (Sekunden)"
            type="number"
            :min="5"
            :max="3600"
            step="1"
          />
        </template>
      </f7List>

      <NativeSectionTitle
        title="Geräteüberwachung"
        help="Ausfallzeit bis zur Sensorausfallmeldung. Hysterese: Temperaturanstieg über die normale Grenze vor automatischer Rücksetzung."
      />
      <f7List strong inset dividers-ios>
        <template #list>
          <NativeSettingInput
            v-model="settings.outage_delay_seconds"
            label="Ausfallzeit (s)"
            accessible-label="Ausfallzeit (Sekunden)"
            type="number"
            :min="5"
            :max="3600"
            step="1"
          />
          <NativeSettingInput
            v-model="settings.hysteresis_c"
            label="Hysterese (°C)"
            type="number"
            :min="0.01"
            :max="5"
            step="any"
          />
        </template>
      </f7List>

      <NativeSectionTitle
        title="Nachtausnahme"
        help="Standard-Endzeit für neue Ausnahmen. Bestehende Ausnahmen bleiben unverändert. Uhrzeiten gelten für Europe/Zurich."
      />
      <f7List strong inset dividers-ios>
        <template #list>
          <NativeSettingInput
            v-model="settings.override_end_time"
            label="Ende der Ausnahme"
            type="time"
            step="60"
          />
        </template>
      </f7List>

      <div
        v-if="validation || saveError || saving || dirty"
        class="settings-status"
        role="status"
        aria-live="polite"
      >
        <p v-if="validation" class="status-error">{{ validation }} Nicht gespeichert.</p>
        <p v-if="saveError" class="status-error">{{ saveError }}</p>
        <p v-else-if="saving">Wird gespeichert …</p>
        <p v-else-if="dirty && !validation">Änderungen werden gespeichert …</p>
        <BaseButton v-if="saveError" :disabled="!!validation || saving" @click="save"
          >Erneut versuchen</BaseButton
        >
        <BaseButton v-if="validation && !saving && !uncertain" @click="resetDraft"
          >Ungültige Änderungen verwerfen</BaseButton
        >
      </div>
    </form>
  </section>
</template>

<style scoped>
.warning-settings {
  --f7-list-item-padding-vertical: 3px;
  --f7-list-item-min-height: 48px;
}

.settings-status,
.settings-actions {
  margin: 12px 16px;
}

.settings-status {
  font-size: 0.85rem;
  color: var(--sw-muted);
}

.settings-status p {
  margin: 4px 0;
}

.status-error {
  color: var(--sw-critical);
}
</style>
