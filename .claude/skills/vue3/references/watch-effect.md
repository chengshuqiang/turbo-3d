---
skill: vue3
title: watchEffect
category: 响应式：核心
names: [watchEffect]
summary: 自动收集回调中的响应式依赖并立即执行，省去手写监听源
---

# `watchEffect`

> 返回目录：[index.md](../index.md)

## 用途

立即执行一次回调，并自动追踪回调中同步读取到的响应式依赖，依赖变化时重新执行。
属于响应式核心 API 中的侦听器，与 `watch` 的差异是不声明源、拿不到旧值、首次即执行。

## 何时使用 / 何时不用

- 用：依赖较多且都写在同步代码里，逐个列源很啰嗦。
- 用：需要立即执行一次的初始化逻辑，如按筛选条件同步本地缓存。
- 用：逻辑内聚，读什么就依赖什么，重构时不用同步改源列表。
- 不用：需要旧值做对比，用 `watch`。
- 不用：依赖在 `await` 之后才读取，这些异步读取不会被追踪。

## 签名与返回值

```ts
watchEffect(effect: (onCleanup: (fn: () => void) => void) => void, options?: WatchOptions): WatchHandle
```

返回停止句柄，调用 `.stop()` 可提前停止侦听。

| 参数 / 选项 | 类型                        | 说明与默认值                            |
| ----------- | --------------------------- | --------------------------------------- |
| `effect`    | `(onCleanup) => void`       | 立即执行，同步读取的响应式值被自动追踪  |
| `onCleanup` | `(fn: () => void) => void`  | 下次执行前与停止时调用                  |
| `flush`     | `'pre' \| 'post' \| 'sync'` | 回调执行时机，默认 `'pre'`              |
| `once`      | `boolean`                   | 3.4+ 只执行一次后自动停止，默认 `false` |

## 使用规范

1. 只在同步代码中读取依赖，`await` 之后读取的响应式值不会被追踪。
2. 回调内创建的定时器、请求、监听必须交给 `onCleanup` 清理，避免叠加。
3. 异步请求要做竞态处理，用 `AbortController` 或递增序号丢弃过期结果。
4. 组件内创建的侦听器随卸载自动停止，组件外创建必须保存句柄并 `stop()`。
5. 不要在回调里修改自身依赖的状态，会形成无限循环。
6. 需要读取更新后的 DOM 时改用 `watchPostEffect`。

## 反例

```ts
// 错误：依赖在 await 之后才读取，永远不会被追踪
watchEffect(async () => {
  const res = await fetchList()
  console.log(state.page)
})
// 错误：回调内修改自身依赖，形成死循环
watchEffect(() => {
  count.value = count.value + 1
})
```

## 示例

```ts
import { onScopeDispose, ref, watchEffect } from 'vue'

const keyword = ref('')
const page = ref(1)
const controller = ref<AbortController | null>(null)

// 同步读取 keyword 与 page，二者变化都会重新执行
const stop = watchEffect((onCleanup) => {
  const q = keyword.value.trim()
  const p = page.value

  controller.value?.abort() // 取消上一次请求
  const ac = new AbortController()
  controller.value = ac
  onCleanup(() => ac.abort()) // 下次执行前清理，避免叠加

  fetchList({ q, p, signal: ac.signal }).then(applyResult)
})

// 组件外创建的侦听器必须手动停止
onScopeDispose(() => stop())
```
