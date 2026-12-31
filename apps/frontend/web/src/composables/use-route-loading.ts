import { ref } from 'vue'
import type { Ref } from 'vue'
import { ROUTE_LOADING_DELAY_MS, ROUTE_LOADING_MIN_VISIBLE_MS } from '@/constant'

const isRouteLoading = ref(false)
let showTimer: number | null = null
let hideTimer: number | null = null
let shownAt = 0

/**
 * 路由切换 loading：延迟显示避免闪烁，并保证最短显示时长，
 * 防止骨架屏出现后因为页面瞬间加载完成而立刻消失。
 */
export function startRouteLoading(): void {
  if (hideTimer !== null) {
    window.clearTimeout(hideTimer)
    hideTimer = null
  }
  if (showTimer !== null || isRouteLoading.value) {
    return
  }
  showTimer = window.setTimeout(() => {
    showTimer = null
    shownAt = Date.now()
    isRouteLoading.value = true
  }, ROUTE_LOADING_DELAY_MS)
}

export function stopRouteLoading(): void {
  if (showTimer !== null) {
    window.clearTimeout(showTimer)
    showTimer = null
  }
  if (!isRouteLoading.value) {
    return
  }

  const remaining = ROUTE_LOADING_MIN_VISIBLE_MS - (Date.now() - shownAt)
  if (remaining <= 0) {
    isRouteLoading.value = false
    return
  }
  hideTimer = window.setTimeout(() => {
    hideTimer = null
    isRouteLoading.value = false
  }, remaining)
}

export function useRouteLoading(): { isRouteLoading: Ref<boolean> } {
  return { isRouteLoading }
}
