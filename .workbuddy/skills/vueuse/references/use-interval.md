---
skill: vueuse
title: useInterval
category: Animation 动画 / 定时
names: [useInterval, useIntervalFn]
summary: 按固定间隔重复执行回调或计数，返回可暂停、恢复与重置的控制器
---

# `useInterval` / `useIntervalFn`

> VueUse（vueuse）· 分类：Animation 动画 / 定时
> 返回目录：[index.md](../index.md)

## 用途

`useIntervalFn` 把 `setInterval` 包成可控制的对象，返回 `isActive` / `pause()` / `resume()`，组件卸载自动清理；`useInterval` 在其之上维护一个自增 `counter`，用于"每 5 秒轮询接口并计数"这类只要有节拍就跑的场景。用途包括轮询、倒计时、自动轮播。

## 何时使用 / 何时不用

- 用：定时轮询接口（配合 `useOnline` 在离线时暂停）。
- 用：自动轮播、节拍动画。
- 用：需要按暂停/恢复控制而不销毁组件。
- 不用：只延时执行一次，用 `useTimeoutFn`。
- 不用：需要按真实时钟对齐（整分整秒），用 `useNow` / `useTimestamp`。
- 不用：需要后台也精确计时（标签页休眠会漂移），改用服务端时间校验或 Web Worker。

## 签名与返回值

```ts
const { isActive, pause, resume } = useIntervalFn(() => poll(), 5000, options?)
const { counter, reset, pause, resume } = useInterval(5000, options?)
```

| 参数 / 选项                 | 类型         | 说明与默认值                                        |
| --------------------------- | ------------ | --------------------------------------------------- |
| `cb`                        | `() => void` | `useIntervalFn` 的周期回调，不能是阻塞的重活        |
| `interval`                  | `number`     | 间隔毫秒，默认 `1000`                               |
| `options.immediate`         | `boolean`    | 默认 `true`；为 `false` 时不自动启动，需 `resume()` |
| `options.immediateCallback` | `boolean`    | 默认 `false`；为 `true` 时启动立即执行一次          |

`useIntervalFn` 返回 `{ isActive, pause, resume }`；`useInterval` 额外返回 `counter`（`Ref<number>`）与 `reset()`。组件卸载时定时器自动清除，无需手动 `pause`。

## 使用规范

1. `cb` 是同步回调，内部异步逻辑不会被间隔等待，慢请求会叠加多个并发，务必加"是否进行中"标记。
2. 页面隐藏（`document.hidden`）时应 `pause()`，否则后台空转耗电并在恢复时集中触发。
3. 浏览器会限制后台标签页的定时器频率，间隔不准是正常现象，不要用它做精确计时。
4. `immediate: false` + 手动 `resume()` 适合"登录后才开始轮询"，避免无 token 的无效请求。
5. 组件外调用（store、路由守卫）返回的 `pause` 必须被调用，定时器不会随任何东西自动停止。
6. 轮询中若接口失败要退避（拉长间隔），连续失败时暂停而不是持续轰炸。
7. SSR 安全：服务端不会真正跑定时器，但 `immediate: true` 会在服务端创建计时器造成泄漏，SSR 场景建议显式关掉再在客户端启动。
8. 需要"只在可见时运行"的组合，直接用 `useIntervalFn` + `useDocumentVisibility` 判断，别自己写双重标记。

## 反例

```ts
// 错误：轮询回调里发请求却不防重入，慢接口会堆叠并发
useIntervalFn(() => api.refresh(), 1000)

// 错误：后台标签页持续轮询
useIntervalFn(() => api.refresh(), 1000) // 未与页面可见性联动
```

## 示例

```vue
<script setup lang="ts">
import { useDocumentVisibility, useIntervalFn, useOnline } from '@vueuse/core'
import { ref } from 'vue'

const { isOnline } = useOnline()
const visibility = useDocumentVisibility()
const pending = ref(false)

// 手动启动，避免首屏在未就绪时就开始轮询
const { isActive, pause, resume } = useIntervalFn(
  async () => {
    if (pending.value) return // 防重入
    if (!isOnline.value || visibility.value !== 'visible') return // 离线/后台不请求
    pending.value = true
    try {
      await api.poll()
    } finally {
      pending.value = false
    }
  },
  5000,
  { immediate: false },
)

resume() // 就绪后启动；离开页面时可 pause()
</script>

<template>
  <p>轮询状态：{{ isActive ? '运行中' : '已暂停' }}</p>
  <button @click="isActive ? pause() : resume()">{{ isActive ? '暂停' : '继续' }}</button>
</template>
```
