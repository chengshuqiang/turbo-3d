/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 后端服务地址（不含 /api/v1 前缀，前缀由 shared 的 API_PREFIX 拼接），例如 http://localhost:4000 */
  readonly VITE_API_BASE_URL?: string
  /** 认证服务地址（不含 /api/v1 前缀），例如 http://localhost:4020 */
  readonly VITE_AUTH_BASE_URL?: string
  /** 监控后端基础地址，例如 http://localhost:4010 */
  readonly VITE_MONITOR_API_BASE_URL?: string
  /** 仅显式设为 true 时启用浏览器监控 */
  readonly VITE_MONITOR_ENABLED?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
