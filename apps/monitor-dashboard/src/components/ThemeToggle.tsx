import { Button } from 'antd'
import { useThemeMode } from '@/hooks/use-theme-mode'
import { THEME_LABEL_TO_DARK, THEME_LABEL_TO_LIGHT } from '@/constants'

/** 月亮：表示当前为浅色，点击进入深色模式。 */
function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false">
      <path
        d="M12.3 3a9 9 0 1 0 8.7 11.4 7.2 7.2 0 0 1-8.7-8.7A9 9 0 0 1 12.3 3Z"
        fill="currentColor"
      />
    </svg>
  )
}

/** 太阳：表示当前为深色，点击回到浅色模式。 */
function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="4.2" fill="currentColor" />
      <path
        d="M12 2.4v2.2M12 19.4v2.2M2.4 12h2.2M19.4 12h2.2M5.2 5.2l1.6 1.6M17.2 17.2l1.6 1.6M18.8 5.2l-1.6 1.6M6.8 17.2l-1.6 1.6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  )
}

/**
 * 明暗主题切换：与 web 端保持一致，使用无文字的图标按钮，
 * 当前模式通过 aria-label / title 表达，避免页头出现额外文字控件。
 */
export function ThemeToggle() {
  const { mode, toggleMode } = useThemeMode()
  const isDark = mode === 'dark'
  const label = isDark ? THEME_LABEL_TO_LIGHT : THEME_LABEL_TO_DARK

  return (
    <Button
      type="text"
      size="small"
      className="theme-toggle"
      aria-label={label}
      title={label}
      onClick={toggleMode}
      icon={isDark ? <SunIcon /> : <MoonIcon />}
    />
  )
}
