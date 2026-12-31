import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/App'
import { MonitorErrorBoundary } from '@/components/MonitorErrorBoundary'
import { initializeSelfMonitor } from '@/monitor'
import '@/styles/global.css'

initializeSelfMonitor()

const container = document.getElementById('root')
if (!container) throw new Error('Missing #root container')

createRoot(container).render(
  <StrictMode>
    <MonitorErrorBoundary>
      <App />
    </MonitorErrorBoundary>
  </StrictMode>,
)
