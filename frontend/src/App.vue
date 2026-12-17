<script setup lang="ts">
import { ref, onMounted } from 'vue'

interface HealthResponse {
  service: string
  status: string
  version: string
}

const health = ref<HealthResponse | null>(null)
const loading = ref(false)
const error = ref('')

async function checkBackend() {
  loading.value = true
  error.value = ''
  health.value = null

  try {
    const response = await fetch('/api/v1/health')

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`)
    }

    health.value = await response.json()
  } catch (err) {
    error.value =
      err instanceof Error
        ? err.message
        : 'Unbekannter Verbindungsfehler'
  } finally {
    loading.value = false
  }
}

onMounted(checkBackend)
</script>

<template>
  <main class="container">
    <header>
      <p class="brand">TOFUBOX / IOT</p>
      <h1>Smart Window</h1>
      <p>Intelligent Window Monitoring</p>
    </header>

    <section class="card">
      <h2>System Status</h2>

      <p v-if="loading">
        Verbindung wird geprüft ...
      </p>

      <p v-else-if="error" class="error">
        Backend nicht erreichbar: {{ error }}
      </p>

      <div v-else-if="health">
        <p :class="health.status === 'ok' ? 'online' : 'error'">
          Backend: {{ health.status === 'ok' ? 'Online' : health.status }}
        </p>

        <p>Service: {{ health.service }}</p>
        <p>API-Version: {{ health.version }}</p>
      </div>

      <button
        :disabled="loading"
        @click="checkBackend"
      >
        Verbindung prüfen
      </button>
    </section>

    <footer>
      Smart Window · Development Build 0.1.0
    </footer>
  </main>
</template>

<style>
:root {
  font-family: system-ui, sans-serif;
  color: #f3f4f6;
  background: #111827;
  color-scheme: dark;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
}

.container {
  max-width: 640px;
  margin: 0 auto;
  padding: 32px 20px;
}

.brand {
  color: #94a3b8;
  font-size: 12px;
  letter-spacing: 2px;
}

h1 {
  font-size: 32px;
  margin: 12px 0;
}

.card {
  background: #1f2937;
  border: 1px solid #374151;
  border-radius: 16px;
  padding: 24px;
  margin-top: 32px;
}

.online {
  color: #4ade80;
}

.error {
  color: #f87171;
}

button {
  width: 100%;
  padding: 12px;
  margin-top: 16px;
  border: none;
  border-radius: 8px;
  background: #2563eb;
  color: white;
  font-size: 15px;
  cursor: pointer;
}

button:disabled {
  opacity: 0.5;
}

footer {
  color: #94a3b8;
  font-size: 12px;
  margin-top: 24px;
  text-align: center;
}
</style>