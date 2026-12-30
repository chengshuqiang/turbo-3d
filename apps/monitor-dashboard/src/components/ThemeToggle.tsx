import { Switch } from 'antd'
import { useThemeMode } from '@/hooks/use-theme-mode'

/** 明暗主题切换：用文本开关，避免为大屏引入图标依赖。 */
export function ThemeToggle() {
  const { mode, toggleMode } = useThemeMode()

  return (
    <Switch
      checked={mode === 'dark'}
      onChange={() => toggleMode()}
      checkedChildren="夜"
      unCheckedChildren="日"
      aria-label="切换明暗模式"
    />
  )
}
