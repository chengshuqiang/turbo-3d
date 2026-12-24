---
skill: vue3
title: watchSyncEffect
category: 响应式：核心
names: [watchSyncEffect]
summary: 依赖变化时同步立即执行的回调，用于即时阻断非法状态
---

# `watchSyncEffect`

> 返回目录：[index.md](../index.md)

## 用途

`watchEffect` 的同步版本，依赖一变化就立刻执行回调，不等组件更新周期。
属于响应式核心 API 中的侦听器，等价于 `flush: 'sync'`，用于需要即时纠正非法值的场景。

## 何时使用 / 何时不用

- 用：数值输入需即时钳制范围，避免非法值短暂进入渲染。
- 用：需要在同一 tick 内基于最新值做连锁判断。
- 用：调试时逐次记录状态变化轨迹，不漏任何一次。
- 不用：需要读取更新后的 DOM，用 `watchPostEffect`。
- 不用：常规数据同步，默认 `pre` 时机已足够且性能更好。

## 签名与返回值

```ts
watchSyncEffect(effect: (onCleanup: (fn: () => void) => void) => void): WatchHandle
```

返回停止句柄；回调在每次依赖变更时同步执行，一个事件循环内可能触发多次。

| 参数 / 选项 | 类型                       | 说明与默认值                              |
| ----------- | -------------------------- | ----------------------------------------- |
| `effect`    | `(onCleanup) => void`      | 同步执行的回调                            |
| `onCleanup` | `(fn: () => void) => void` | 下次执行前与停止时调用                    |
| `flush`     | 固定 `'sync'`              | 等价 `watchEffect(fn, { flush: 'sync' })` |

## 使用规范

1. 回调必须足够轻量，同步时机下耗时操作会阻塞渲染与用户输入。
2. 一次事件中修改多个依赖会触发多次回调，避免在这里发请求。
3. 回调内再次修改被监听的依赖可能形成同步死循环，必须有收敛条件。
4. 不要在这里操作 DOM，此时 DOM 尚未更新。
5. 组件外创建时必须保存句柄并 `stop()`，否则相关对象无法回收。
6. SSR 渲染期同样会同步执行，回调里禁止访问浏览器 API。

## 反例

```ts
// 错误：同步回调里发请求，输入每个字符都触发一次
watchSyncEffect(() => fetchSuggest(keyword.value))
// 错误：同步修改自身依赖且无收敛条件，页面卡死
watchSyncEffect(() => {
  if (count.value < 10) count.value++
})
```

## 示例

```ts
import { ref, watchSyncEffect } from 'vue'

const quantity = ref(1)
const price = ref(0)

// 输入过程中即时纠正非法值，避免非法数据进入渲染
watchSyncEffect(() => {
  if (!Number.isFinite(quantity.value) || quantity.value < 1) {
    quantity.value = 1 // 写入前已判断，不会振荡
  }
})

// 同步记录每一次变更，便于排查来源
watchSyncEffect(() => {
  console.debug('[trace] price changed', price.value)
})
```
