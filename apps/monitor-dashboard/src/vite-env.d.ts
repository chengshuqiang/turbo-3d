/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_MONITOR_API_BASE_URL?: string
  readonly VITE_MONITOR_QUERY_TOKEN?: string
  readonly VITE_MONITOR_APP?: string
  readonly VITE_MONITOR_ENABLED?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
