<script setup lang="ts">
import { onMounted, onUnmounted, ref, shallowRef, computed } from "vue";
import {
  makeSceneContext,
  type FloorplanResponse,
  type SceneContext,
  type SystemStatus,
} from "../services/floorplanAdapter";

type SceneElement = HTMLElement & {
  plan: FloorplanResponse["plan"];
  hass: SceneContext;
  forceMap: boolean;
  hideControls: boolean;
  updateComplete?: Promise<unknown>;
};
const host = ref<HTMLDivElement | null>(null);
const model = shallowRef<FloorplanResponse | null>(null);
const status = shallowRef<SystemStatus | null>(null);
const loading = ref(false);
const modelError = ref("");
const statusError = ref("");
const rendererError = ref("");
const forceMap = ref(false);
const lastUpdate = computed(() =>
  status.value
    ? new Date(status.value.fetched_at).toLocaleTimeString("de-CH", {
        timeZone: "Europe/Zurich",
      })
    : "—",
);
let scene: SceneElement | null = null;
let timer: ReturnType<typeof setInterval> | undefined;
let modelRequest: AbortController | undefined;
let sensorRequest: AbortController | undefined;
let disposed = false;
let rendererReady = false;

async function readJson<T>(path: string, request: AbortController): Promise<T> {
  const timeout = setTimeout(() => request.abort(), 15000);
  try {
    const response = await fetch(path, {
      signal: request.signal,
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return (await response.json()) as T;
  } finally {
    clearTimeout(timeout);
  }
}

function updateScene() {
  if (scene && model.value)
    scene.hass = makeSceneContext(model.value.bindings, status.value);
}

async function loadRenderer() {
  if (rendererReady) return;

  if (customElements.get("fp-scene")) {
    rendererReady = true;
    return;
  }

  const url = `${import.meta.env.BASE_URL}vendor/floorplan-3d/floorplan-3d.js`;

  await new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");

    script.type = "module";
    script.src = url;

    script.onload = () => resolve();

    script.onerror = () => {
      script.remove();

      reject(new Error("Floorplan-3D-Renderer konnte nicht geladen werden."));
    };

    document.head.appendChild(script);
  });

  if (!customElements.get("fp-scene")) {
    throw new Error("fp-scene wurde nicht registriert.");
  }

  rendererReady = true;
}

async function mountScene() {
  if (!model.value || !host.value || disposed) return;
  try {
    await loadRenderer();
    if (disposed || !host.value || !model.value) return;
    // The original component disposes its WebGL resources on disconnect.
    // Always create a new element when switching between 2D and 3D.
    if (scene) scene.remove();
    const element = document.createElement("fp-scene") as SceneElement;
    element.plan = model.value.plan;
    element.hass = makeSceneContext(model.value.bindings, status.value);
    element.forceMap = forceMap.value;
    element.hideControls = false;
    element.style.display = "block";
    element.style.height = "100%";
    element.addEventListener("hass-more-info", (event) =>
      event.stopPropagation(),
    );
    scene = element;
    host.value.replaceChildren(element);
    await element.updateComplete;
    rendererError.value = "";
  } catch (error) {
    if (!disposed)
      rendererError.value =
        error instanceof Error
          ? error.message
          : "Renderer konnte nicht gestartet werden.";
  }
}

async function refreshModel() {
  if (loading.value || disposed) return;
  loading.value = true;
  modelError.value = "";
  const request = new AbortController();
  modelRequest = request;
  try {
    const result = await readJson<FloorplanResponse>(
      "/api/v1/floorplan",
      request,
    );
    if (disposed) return;
    if (
      result.version !== 1 ||
      !Array.isArray(result.plan?.rooms) ||
      !result.bindings
    )
      throw new Error("Ungültiges Modell.");
    const changed = !model.value || result.revision !== model.value.revision;
    model.value = result;
    if (changed && scene) {
      scene.plan = result.plan;
      updateScene();
    } else if (!scene || rendererError.value) await mountScene();
    else updateScene();
  } catch (error) {
    if (!disposed)
      modelError.value = request.signal.aborted
        ? "Zeitüberschreitung"
        : error instanceof Error
          ? error.message
          : "Modell nicht verfügbar";
  } finally {
    loading.value = false;
    modelRequest = undefined;
  }
}

async function refreshSensors() {
  if (sensorRequest || disposed) return;
  const request = new AbortController();
  sensorRequest = request;
  try {
    const result = await readJson<SystemStatus>("/api/v1/status", request);
    if (disposed) return;
    if (result.home_assistant !== "online" || !Array.isArray(result.rooms))
      throw new Error("Ungültige Sensorantwort");
    status.value = result;
    statusError.value = "";
  } catch (error) {
    if (disposed) return;
    // The upstream renderer may pose an unknown window as closed. Do not show
    // old or missing states as a trustworthy live 3D scene.
    status.value = null;
    statusError.value = request.signal.aborted
      ? "Zeitüberschreitung"
      : error instanceof Error
        ? error.message
        : "Sensordaten nicht verfügbar";
  } finally {
    sensorRequest = undefined;
    if (!disposed) updateScene();
  }
}

function changeMode() {
  forceMap.value = !forceMap.value;
  void mountScene();
}
function onVisibility() {
  if (document.visibilityState === "visible") void refreshSensors();
}
onMounted(() => {
  void refreshModel();
  void refreshSensors();
  timer = setInterval(() => void refreshSensors(), 5000);
  document.addEventListener("visibilitychange", onVisibility);
});
onUnmounted(() => {
  disposed = true;
  clearInterval(timer);
  modelRequest?.abort();
  sensorRequest?.abort();
  scene?.remove();
  scene = null;
  document.removeEventListener("visibilitychange", onVisibility);
});
const unknownWindows = computed(
  () =>
    !status.value ||
    Object.keys(model.value?.bindings ?? {}).some(
      (id) =>
        !status.value?.rooms.some(
          (r) => r.id === id && (r.window === "open" || r.window === "closed"),
        ),
    ),
);
</script>

<template>
  <section class="sw-view" aria-labelledby="floorplan-title">
    <div class="sw-section-heading">
      <div>
        <p class="sw-eyebrow">DIGITAL TWIN</p>
        <h2 id="floorplan-title">3D View</h2>
      </div>
      <button
        type="button"
        class="sw-refresh"
        :disabled="loading"
        @click="refreshModel"
      >
        {{ loading ? "Lädt …" : "Modell laden" }}
      </button>
    </div>
    <p class="sw-view-intro">
      Dein Wohnungsmodell aus Home Assistant – mit Fensterzuständen und
      Raumklima.
    </p>
    <p v-if="modelError" class="sw-alert" role="alert">
      Modellabruf fehlgeschlagen: {{ modelError }}.
      {{ model ? "Letztes Modell bleibt sichtbar." : "" }}
    </p>
    <p v-if="rendererError" class="sw-alert" role="alert">
      3D-Renderer: {{ rendererError }}
    </p>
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
      <button type="button" class="sw-view-action" @click="changeMode">
        {{ forceMap ? "3D View" : "2D View" }}
      </button>
      <span class="sw-view-note"
        >Modellrevision {{ model.revision }} · Nur Ansicht</span
      >
    </div>
    <p v-if="statusError" class="sw-alert" role="alert">
      Live-Daten nicht verfügbar: {{ statusError }}
    </p>
    <div v-if="status" class="fp-live" aria-label="Live-Sensorzustände">
      <article v-for="room in status.rooms" :key="room.id" class="fp-room">
        <strong>{{ room.name }}</strong>
        <span :class="room.window">{{
          room.window === "open"
            ? "Offen"
            : room.window === "closed"
              ? "Geschlossen"
              : "Unbekannt"
        }}</span>
        <small
          >{{
            room.temperature_c === null
              ? "—"
              : room.temperature_c.toFixed(2) + " °C"
          }}
          ·
          {{
            room.humidity_percent === null
              ? "—"
              : room.humidity_percent.toFixed(2) + " %"
          }}</small
        >
      </article>
    </div>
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
.fp-live {
  display: grid;
  grid-template-columns: 1fr;
  gap: 10px;
  margin-block: 12px;
}
.fp-room {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 6px;
  border: 1px solid var(--sw-border);
  border-radius: 14px;
  padding: 12px;
  font-size: 0.9rem;
}
.fp-room small {
  grid-column: 1 / -1;
  color: var(--sw-muted);
}
.fp-room .open {
  color: var(--sw-open);
}
.fp-room .closed {
  color: var(--sw-closed);
}
.fp-room .unknown {
  color: var(--sw-unknown);
}
@media (min-width: 640px) {
  .fp-live {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
