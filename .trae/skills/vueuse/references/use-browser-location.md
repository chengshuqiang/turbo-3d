---
skill: vueuse
title: useBrowserLocation
category: Browser 浏览器
names: [useBrowserLocation, usePerformanceObserver, useMemory]
summary: 响应式读取地址栏信息，并采集性能条目与 JS 堆内存等浏览器诊断数据
---

# `useBrowserLocation` / `usePerformanceObserver` / `useMemory`

> VueUse（vueuse）· 分类：Browser 浏览器
> 返回目录：[index.md](../index.md)

## 用途

`useBrowserLocation` 把 `location` 的 `href` / `pathname` / `search` / `hash` / `state` 等字段变成响应式，用于不引路由的轻量场景或调试。`usePerformanceObserver` 采集 LCP、长任务等性能条目，`useMemory` 读 `performance.memory` 的堆占用，用于埋点与性能面板。

## 何时使用 / 何时不用

- 用：非 SPA 或微前端场景里读 query/hash 做筛选。
- 用：需要采集首屏性能指标并上报。
- 用：内部调试面板展示 JS 堆内存占用。
- 不用：项目已用 vue-router，路由状态一律以 `useRoute()` 为准，改用 `@vueuse/router` 的 `useRouteQuery`。
- 不用：需要可靠的跨浏览器内存监控，`performance.memory` 仅 Chromium 支持。
- 不用：需要生产级 RUM 指标，接入专门的监控 SDK 更完整。

## 签名与返回值

```ts
const location = useBrowserLocation()
const { entries, start, stop, isSupported } = usePerformanceObserver({
  entryTypes: ['largest-contentful-paint'],
})
const { usedJSHeapSize, totalJSHeapSize, jsHeapSizeLimit } = useMemory()
```

| 参数 / 选项            | 类型       | 说明与默认值                                                                               |
| ---------------------- | ---------- | ------------------------------------------------------------------------------------------ |
| `useBrowserLocation()` | 无参       | 返回 `Ref<Location>`，含 `hash` / `host` / `href` / `pathname` / `search` / `state` 等字段 |
| `options.entryTypes`   | `string[]` | 订阅的性能条目类型，如 `['paint', 'longtask']`                                             |
| `options.immediate`    | `boolean`  | 默认 `true`；为 `false` 时需手动 `start()`                                                 |

`usePerformanceObserver` 返回 `entries`（`Ref<PerformanceEntry[]>`）、`isSupported`、`start()` / `stop()`；`useMemory` 返回若干 `Ref<number>` 与 `isSupported`。

## 使用规范

1. SSR 安全：三者内部都有 `isClient` 守卫，`setup` 顶层调用不会在服务端报错，但服务端只能拿到默认值；不要用它们的值渲染首屏分支，否则会水合不一致。
2. `useBrowserLocation` 不监听 `history.pushState` 之外的内部状态变化，`replaceState` 后 `state` 字段需重新读取，别拿它替代路由。
3. `usePerformanceObserver` 必须在页面早期订阅才能拿到 `largest-contentful-paint` 等首屏指标，放到组件挂载后才订阅会漏采。
4. `entryTypes` 浏览器支持不一致（`longtask` 仅 Chromium），用 `isSupported` 做降级。
5. `entries` 会随采集不断增长，长时间运行的页面需定期清空或只保留最后一次（`entries.value.at(-1)`）。
6. 用完务必 `stop()`，尤其单页应用路由切换后旧组件仍在采集，会造成数据重复上报。
7. `useMemory` 的单位是字节（`usedJSHeapSize`），展示前换算成 MB；数据有精度误差，不适合做告警阈值。
8. 性能与内存数据仅用于观测，不要用它们驱动业务逻辑分支。

## 反例

```ts
// 错误：setup 顶层调用，SSR 直接 window is not defined
const location = useBrowserLocation()

// 错误：订阅后不停，路由来回切换导致同一指标重复上报
usePerformanceObserver({ entryTypes: ['longtask'] })
```

## 示例

```vue
<script setup lang="ts">
import { tryOnMounted, useBrowserLocation, usePerformanceObserver } from '@vueuse/core'
import { computed, onBeforeUnmount, watch } from 'vue'

// 只在客户端执行
const location = useBrowserLocation()
const keyword = computed(() => new URLSearchParams(location.value.search).get('kw') ?? '')

let stopObserver: (() => void) | undefined

tryOnMounted(() => {
  const { entries, start, stop, isSupported } = usePerformanceObserver({
    entryTypes: ['largest-contentful-paint'],
  })

  if (isSupported.value) {
    start()
    // 首屏只需最后一次 LCP 值
    watch(entries, (list) => {
      const last = list.at(-1)
      if (last) reportMetric('lcp', last.startTime)
    })
    stopObserver = stop
  }
})

onBeforeUnmount(() => {
  stopObserver?.() // 卸载时停止采集，避免重复上报
})
</script>
```
