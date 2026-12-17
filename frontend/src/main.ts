import { createApp } from 'vue'
import '@fontsource-variable/nunito-sans'

import App from './App.vue'
import router from './router'
import { registerServiceWorker } from './services/pwa'

createApp(App).use(router).mount('#app')

registerServiceWorker()
