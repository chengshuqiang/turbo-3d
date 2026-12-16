import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { initialize as initializeMonitor } from '@3d-studio/monitor-sdk'
import ElementPlus from 'element-plus'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import 'element-plus/dist/index.css'
import App from './App.vue'
import './styles/main.css'

const app = createApp(App)

const monitorBaseUrl = import.meta.env.VITE_MONITOR_API_BASE_URL?.trim()
if (import.meta.env.VITE_MONITOR_ENABLED === 'true' && monitorBaseUrl) {
  initializeMonitor({
    baseUrl: monitorBaseUrl,
    appName: '3d-studio-web',
    appId: '3d-studio-web',
    environment: import.meta.env.MODE,
    capturePerformance: true,
    captureErrors: true,
    captureApi: false,
    vueApp: app,
  })
}

app.use(createPinia())
app.use(ElementPlus, { locale: zhCn })
app.mount('#app')
