import { ref, watch } from 'vue'
import type { Ref } from 'vue'
import type { ThemeMode } from '@/types'
import { THEME_DARK_CLASS, THEME_STORAGE_KEY } from '@/constant'

const themeMode = ref<ThemeMode>('light')
let initialized = false

function resolveInitialMode(): ThemeMode {
  const stored = window.localStorage.getItem(THEME_STORAGE_KEY)
  if (stored === 'light' || stored === 'dark') {
    return stored
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function applyMode(mode: ThemeMode): void {
  document.documentElement.classList.toggle(THEME_DARK_CLASS, mode === 'dark')
}

/**
 * 明暗主题：首次调用时确定初始模式（本地记录优先，否则跟随系统），
 * 之后的读写都作用于同一份模块级状态，页面内所有切换入口保持同步。
 */
export function useThemeMode(): {
  themeMode: Ref<ThemeMode>
  toggleTheme: () => void
} {
  if (!initialized) {
    themeMode.value = resolveInitialMode()
    initialized = true
  }

  watch(themeMode, applyMode, { immediate: true })

  function toggleTheme(): void {
    themeMode.value = themeMode.value === 'dark' ? 'light' : 'dark'
    window.localStorage.setItem(THEME_STORAGE_KEY, themeMode.value)
  }

  return { themeMode, toggleTheme }
}
