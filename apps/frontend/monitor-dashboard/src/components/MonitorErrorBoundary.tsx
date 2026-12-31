import { Component } from 'react'
import type { ErrorInfo } from 'react'
import { Alert } from 'antd'
import { reportRenderError } from '@/monitor'
import type { MonitorErrorBoundaryProps, MonitorErrorBoundaryState } from '@/types'

/**
 * 大屏自监控错误边界：渲染异常交给 monitor-sdk 上报，同时给出可见的降级提示。
 * SDK 未开启时 `reportRenderError` 是空操作，不影响正常降级。
 */
export class MonitorErrorBoundary extends Component<
  MonitorErrorBoundaryProps,
  MonitorErrorBoundaryState
> {
  override state: MonitorErrorBoundaryState = { failed: false }

  static getDerivedStateFromError(): MonitorErrorBoundaryState {
    return { failed: true }
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    reportRenderError(error, info.componentStack ?? undefined)
  }

  override render() {
    if (this.state.failed) {
      return (
        <Alert
          className="dashboard-alert"
          type="error"
          showIcon
          message="监控大屏渲染失败"
          description="该异常已尝试上报到 monitor-api，请刷新页面重试。"
        />
      )
    }
    return this.props.children
  }
}
