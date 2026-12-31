import { useCallback, useEffect, useSyncExternalStore } from 'react'
import type { ThemeMode, ThemeModeApi } from '@/types'
import { MONITOR_THEME_STORAGE_KEY } from '@/constants'

const listeners = new Set<() => void>()

function resolveInitialMode(): ThemeMode {
  const stored = window.localStorage.getItem(MONITOR_THEME_STORAGE_KEY)
  if (stored === 'light' || stored === 'dark') {
    return stored
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

let currentMode: ThemeMode = resolveInitialMode()

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function getMode(): ThemeMode {
  return currentMode
}

/**
 * 明暗主题：模块级状态配合 useSyncExternalStore，
 * 让页头切换按钮与图表配置读到同一份模式，切换后一起重算。
 */
export function useThemeMode(): ThemeModeApi {
  const mode = useSyncExternalStore(subscribe, getMode)

  useEffect(() => {
    document.documentElement.dataset.theme = mode
  }, [mode])

  const toggleMode = useCallback(() => {
    currentMode = currentMode === 'dark' ? 'light' : 'dark'
    window.localStorage.setItem(MONITOR_THEME_STORAGE_KEY, currentMode)
    for (const listener of listeners) {
      listener()
    }
  }, [])

  return { mode, toggleMode }
}
