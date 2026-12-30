import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { initialize as initializeMonitor } from '@3d-studio/monitor-sdk'
import ElementPlus from 'element-plus'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import 'element-plus/dist/index.css'
import 'element-plus/theme-chalk/dark/css-vars.css'
import App from '@/App.vue'
import { router } from '@/router'
import {
  MONITOR_MAX_QUEUE_SIZE,
  MONITOR_REPORT_BATCH_SIZE,
  MONITOR_REPORT_INTERVAL_MS,
} from '@/constant'
import '@/styles/main.css'

const app = createApp(App)

const monitorBaseUrl = import.meta.env.VITE_MONITOR_API_BASE_URL?.trim()
if (import.meta.env.VITE_MONITOR_ENABLED === 'true' && monitorBaseUrl) {
  initializeMonitor({
    baseUrl: monitorBaseUrl,
    appName: '3d-studio-web',
    appId: '3d-studio-web',
    environment: import.meta.env.MODE,
    // 兜底定时 flush 间隔、单次上报条数与本地队列上限。
    reportIntervalMs: MONITOR_REPORT_INTERVAL_MS,
    batchSize: MONITOR_REPORT_BATCH_SIZE,
    maxQueueSize: MONITOR_MAX_QUEUE_SIZE,
    capturePerformance: true,
    captureErrors: true,
    captureApi: false,
    vueApp: app,
  })
}

app.use(createPinia())
app.use(ElementPlus, { locale: zhCn })
app.use(router)
app.mount('#app')
