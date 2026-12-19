import { createApp } from 'vue'
import Framework7 from 'framework7'
import Swipeout from 'framework7/components/swipeout'
import Toggle from 'framework7/components/toggle'
import Notification from 'framework7/components/notification'
import Swiper from 'framework7/components/swiper'
import Toast from 'framework7/components/toast'
import Fab from 'framework7/components/fab'
import Framework7Vue from 'framework7-vue/bundle'
import 'framework7/css'
import 'framework7/components/card/css'
import 'framework7/components/swipeout/css'
import 'framework7/components/toggle/css'
import 'framework7/components/notification/css'
import 'framework7/components/toast/css'
import 'framework7/components/swiper/css'
import 'framework7/components/fab/css'
import '@fontsource-variable/nunito-sans'

import App from './App.vue'
import router from './router'
import { registerServiceWorker } from './services/pwa'

Framework7.use([Framework7Vue, Swipeout, Toggle, Notification, Toast, Swiper, Fab])
const app = createApp(App).use(router)
void router.isReady().then(() => app.mount('#app'))

registerServiceWorker()
