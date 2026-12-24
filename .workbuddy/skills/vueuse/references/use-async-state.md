---
skill: vueuse
title: useAsyncState
category: State 状态
names: [useAsyncState]
summary: 把一次 Promise 执行包装成带 state、loading、error 与手动重试的状态机
---

# `useAsyncState`

> VueUse（vueuse）· 分类：State 状态
> 返回目录：[index.md](../index.md)

## 用途

把一个返回 Promise 的函数或 Promise 实例包装成响应式状态：`state` 存结果、`isLoading` 表示进行中、`error` 存异常，并暴露 `execute()` 手动重跑。适合详情加载、初始化数据、提交后刷新这类"单次任务"，省掉三四个 `ref` 与 `try/finally` 样板。

## 何时使用 / 何时不用

- 用：详情页加载单条数据，需要 loading 与错误位。
- 用：页面初始化拉取配置，需要在失败时展示重试按钮。
- 用：提交表单后重新拉取一次最新数据。
- 不用：分页列表、无限滚动，翻页会闪烁且需自管竞态，改用显式 loading + 递增序号。
- 不用：需要缓存、重试、去重、自动失效的业务请求，改用 TanStack Query。
- 不用：需要多任务并发编排，改用 `Promise.all` + 自己的状态封装。

## 签名与返回值

```ts
const { state, isLoading, error, isReady, execute, executeAsync } = useAsyncState(task, initialState, options?)
```

| 参数 / 选项                             | 类型                               | 说明与默认值                                      |
| --------------------------------------- | ---------------------------------- | ------------------------------------------------- |
| `task`                                  | `Promise<T> \| (() => Promise<T>)` | 异步任务，传函数可延迟执行并接收 `execute` 的入参 |
| `initialState`                          | `T`                                | `state` 初始值，决定泛型与模板首帧结构            |
| `options.immediate`                     | `boolean`                          | 默认 `true`；为 `false` 时需手动 `execute()`      |
| `options.delay`                         | `number`                           | 默认 `200` 毫秒；loading 延迟显示，避免闪烁       |
| `options.resetOnExecute`                | `boolean`                          | 默认 `true`；重跑时先把 `state` 重置为初始值      |
| `options.onError` / `options.onSuccess` | `(e) => void`                      | 错误/成功回调，便于统一提示                       |

返回 `state`（`Ref<T>`）、`isLoading` / `isReady`（`Ref<boolean>`）、`error`（`Ref<unknown>`）、`execute()`（不抛错，错误写进 `error`）与 `executeAsync()`（返回 Promise，可 await）。无需手动停止。

## 使用规范

1. 无竞态保护：连续 `execute()` 时旧结果可能后到覆盖新结果，切换详情 id 场景必须自己加序号判断。
2. `immediate: true` 会在 `setup` 阶段就发请求，SSR 下服务端也会执行，非同构接口要显式关掉。
3. `resetOnExecute` 默认 `true`，重试时会先清空 `state`，导致列表类场景闪白，展示旧数据时设为 `false`。
4. `execute()` 不抛错、只写 `error`，需要 `try/catch` 语义时用 `executeAsync()`。
5. `delay` 只影响 `isLoading` 的展示时机，不影响请求本身，别把它当请求节流。
6. 卸载后仍可能回写 `state`，路由切换快的项目需在 `onScopeDispose` 里置位取消标记。
7. 传 `task` 函数才能带参数：`execute(0, userId)` 的第一个参数是 `delay` 覆盖值。
8. 需要"失败自动重试"或"多 key 缓存"时不要在此堆逻辑，换 TanStack Query。

## 反例

```ts
// 错误：用它做分页列表，翻页时 state 被重置导致闪烁
const { state, execute } = useAsyncState(() => api.list(page.value), [])
watch(page, execute)

// 错误：直接 await execute() 想捕获异常，异常其实进了 error
try {
  await execute()
} catch (e) {
  // 这里不会执行
}
```

## 示例

```vue
<script setup lang="ts">
import { useAsyncState } from '@vueuse/core'
import { ref, watch } from 'vue'

interface Detail {
  id: number
  title: string
  content: string
}

const id = ref(1)
let seq = 0

const { state, isLoading, error, executeAsync } = useAsyncState<Detail | null>(
  async () => {
    const current = ++seq
    const data = await api.detail(id.value)
    if (current !== seq) throw new Error('stale') // 丢弃过期响应
    return data
  },
  null,
  {
    immediate: false, // 手动控制时机，SSR 下不发请求
    resetOnExecute: false, // 保留旧数据，避免闪白
    delay: 200,
  },
)

// id 变化时重新拉取
watch(id, () => executeAsync().catch(() => {}), { immediate: true })
</script>

<template>
  <p v-if="isLoading">加载中…</p>
  <p v-else-if="error">加载失败，请重试</p>
  <article v-else-if="state">
    <h1>{{ state.title }}</h1>
    <p>{{ state.content }}</p>
  </article>
</template>
```
