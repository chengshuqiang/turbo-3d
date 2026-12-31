/** 后端监控接入配置。 */
export interface BackendMonitorConfig {
  enabled: boolean
  baseUrl?: string
  appName: string
  appId: string
  environment: string
  release?: string
  slowRequestThresholdMs: number
}
