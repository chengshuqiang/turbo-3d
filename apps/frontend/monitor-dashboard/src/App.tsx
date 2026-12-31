import { Spin, ConfigProvider } from 'antd'
import { DashboardScreen } from '@/components/DashboardScreen'
import { LoginPanel } from '@/components/LoginPanel'
import { DASHBOARD_THEMES } from '@/constants'
import { useAuth } from '@/hooks/use-auth'
import { useThemeMode } from '@/hooks/use-theme-mode'

/**
 * 大屏入口：先恢复/校验登录态，再渲染查询界面。
 * 未登录时只显示登录面板，避免未授权的查询请求打到 monitor-api。
 */
export function App() {
  const { mode } = useThemeMode()
  const auth = useAuth()

  let content
  if (auth.isAuthenticated && auth.user) {
    content = (
      <DashboardScreen
        email={auth.user.email}
        onSignOut={auth.signOut}
        signOutLoading={auth.isSubmitting}
      />
    )
  } else if (auth.status === 'initializing') {
    content = (
      <div className="gate">
        <Spin tip="正在恢复登录状态" />
      </div>
    )
  } else {
    content = (
      <LoginPanel
        onSubmit={auth.signIn}
        isSubmitting={auth.isSubmitting}
        errorMessage={auth.errorMessage}
      />
    )
  }

  return <ConfigProvider theme={DASHBOARD_THEMES[mode]}>{content}</ConfigProvider>
}
