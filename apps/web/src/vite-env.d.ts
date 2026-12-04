/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 后端服务地址（不含 /api/v1 前缀，前缀由 shared 的 API_PREFIX 拼接），例如 http://localhost:4000 */
  readonly VITE_API_BASE_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
