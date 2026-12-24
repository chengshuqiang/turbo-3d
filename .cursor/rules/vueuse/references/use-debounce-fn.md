---
skill: vueuse
title: useDebounceFn
category: Utilities 工具
names: [useDebounceFn, useThrottleFn]
summary: 把高频回调包装成防抖或节流版本，返回函数带 cancel 与 flush 方法
---

# `useDebounceFn` / `useThrottleFn`

> VueUse（vueuse）· 分类：Utilities 工具
> 返回目录：[index.md](../index.md)

## 用途

`useDebounceFn` 让回调在停止触发若干毫秒后才执行一次（搜索输入、表单自动保存）；`useThrottleFn` 保证在时间窗口内最多执行一次（滚动监听、拖拽坐标上报）。返回的函数带 `cancel()` 与 `flush()`，可手动取消或立即执行待执行的那一次。

## 何时使用 / 何时不用

- 用：`input` / `resize` / `scroll` 等高频事件里跑了重活。
- 用：输入停顿后才发请求，避免每敲一个字都发一次。
- 用：需要在组件卸载前取消挂起的执行。
- 不用：只需要对"值"做延迟，不改函数，用 `refDebounced` / `refThrottled`。
- 不用：需要监听源并延迟回调，用 `watchDebounced` / `watchThrottled`。
- 不用：需要请求级去重缓存，改用 TanStack Query 或 `useCached`。

## 签名与返回值

```ts
const onInput = useDebounceFn(fn, 300)
const onScroll = useThrottleFn(fn, 100)
```

| 参数 / 选项                               | 类型                       | 说明与默认值                          |
| ----------------------------------------- | -------------------------- | ------------------------------------- |
| `fn`                                      | `(...args: any[]) => void` | 被包装的回调，`this` 与参数会透传     |
| `ms`                                      | `number`                   | 延迟/间隔毫秒，默认 `200`             |
| `useThrottleFn` 的 `trailing` / `leading` | `boolean`                  | 控制窗口首尾是否执行，默认均为 `true` |

返回新函数，附带 `cancel()`（丢弃待执行）与 `flush()`（立即执行待执行）。返回函数在组件卸载时不会自动取消，需要自行处理。

## 使用规范

1. 卸载不 `cancel()` 会在组件销毁后仍执行一次回调，写已销毁组件状态会产生告警或内存泄漏。
2. 防抖函数是"最后一次"语义，连续触发期间中间调用的返回值都被丢弃，不要指望拿到每次结果。
3. `useThrottleFn` 默认首尾都执行，若只想要首次立即执行，把 `trailing` 设为 `false`。
4. 传入的回调必须是稳定引用，在模板里写 `useDebounceFn(() => ..., 300)` 会每次渲染重建并重置计时。
5. 需要 await 的异步逻辑放被包装函数内部，并自行处理竞态（旧请求后到覆盖新结果）。
6. 参数会被保留：连续调用时只有最后一次的参数生效，需要累积参数就自己在回调里收集。
7. SSR 安全：定时器只在调用时创建，服务端不会触发，但不要在服务端渲染路径里依赖其执行结果。
8. 与 `useEventListener` 组合时把包装后的函数直接作为 handler，不要在模板绑定里再包箭头函数。

## 反例

```vue
<script setup lang="ts">
// 错误：每次渲染都重建防抖函数，计时器被重置，几乎不会触发
const search = useDebounceFn(() => api.search(keyword.value), 300)
</script>

<template>
  <!-- 错误：模板里内联创建，且箭头函数包了一层 -->
  <input @input="useDebounceFn(() => doSearch(), 300)" />
</template>
```

## 示例

```vue
<script setup lang="ts">
import { useDebounceFn, useEventListener, useThrottleFn } from '@vueuse/core'
import { onScopeDispose, ref } from 'vue'

const keyword = ref('')
const scrollTop = ref(0)

// 在 setup 中创建一次，保持稳定引用
const runSearch = useDebounceFn(async (kw: string) => {
  if (!kw.trim()) return
  await api.search(kw)
}, 300)

// 节流上报滚动位置
const reportScroll = useThrottleFn(() => {
  api.track('scroll', { top: window.scrollY })
}, 200)

useEventListener(window, 'scroll', reportScroll, { passive: true })

function onInput(e: Event) {
  const kw = (e.target as HTMLInputElement).value
  keyword.value = kw
  runSearch(kw)
}

// 卸载前取消挂起的执行
onScopeDispose(() => {
  runSearch.cancel()
  reportScroll.cancel()
})
</script>

<template>
  <input :value="keyword" @input="onInput" placeholder="搜索" />
</template>
```
