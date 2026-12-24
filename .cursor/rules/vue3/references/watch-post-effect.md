---
skill: vue3
title: watchPostEffect
category: 响应式：核心
names: [watchPostEffect]
summary: 在组件更新后执行的 watchEffect，可安全读取最新 DOM
---

# `watchPostEffect`

> 返回目录：[index.md](../index.md)

## 用途

`watchEffect` 的便捷写法，回调在组件 DOM 更新完成之后执行，等价于 `flush: 'post'`。
属于响应式核心 API 中的侦听器，用于需要读取更新后 DOM 尺寸、位置或滚动状态的场景。

## 何时使用 / 何时不用

- 用：根据最新内容测量元素高度并同步样式（如自动撑高的文本域）。
- 用：列表渲染后滚动到指定项、恢复滚动位置。
- 用：读取第三方库渲染后的容器尺寸并 resize。
- 不用：只是同步数据或调用接口，用 `watchEffect` 即可。
- 不用：需要在渲染前同步拦截非法值，用 `watchSyncEffect`。

## 签名与返回值

```ts
watchPostEffect(effect: (onCleanup: (fn: () => void) => void) => void): WatchHandle
```

返回停止句柄；首次执行在挂载后的更新周期内，之后每次相关依赖变化都在 DOM 更新后执行。

| 参数 / 选项 | 类型                       | 说明与默认值                              |
| ----------- | -------------------------- | ----------------------------------------- |
| `effect`    | `(onCleanup) => void`      | 回调，此时 DOM 已更新                     |
| `onCleanup` | `(fn: () => void) => void` | 下次执行前与停止时调用                    |
| `flush`     | 固定 `'post'`              | 等价 `watchEffect(fn, { flush: 'post' })` |

## 使用规范

1. 只用于需要 DOM 的场景，数据同步放这里会延迟一帧，可能造成闪烁。
2. 回调内读取 DOM 仍要判空，条件渲染的元素可能不存在。
3. 避免在回调中同步读写样式交替进行，容易触发额外回流。
4. 大量元素测量放到 `nextTick` 后批量处理，或用 `ResizeObserver` 替代。
5. 组件外创建时必须保留返回句柄并手动 `stop()`。
6. 不要在回调中修改触发自身依赖的状态，`post` 时机下更易产生连续重排。
7. SSR 阶段没有 DOM，回调不会执行，不要在这里准备服务端数据。

## 反例

```ts
// 错误：在渲染前读取高度，拿到的是上一次的旧值
watchEffect(() => {
  style.value = { height: `${box.value?.offsetHeight}px` }
})

// 错误：不判断元素是否存在，条件渲染时直接报错
watchPostEffect(() => {
  container.value!.scrollTop = 0
})
```

## 示例

```ts
import { ref, useTemplateRef, watchPostEffect } from 'vue'

const items = ref<string[]>([])
const box = useTemplateRef<HTMLDivElement>('box')
const height = ref(0)

// DOM 更新后再测量，拿到的才是最新内容高度
watchPostEffect(() => {
  items.value.length // 建立依赖：列表数量变化时重新测量
  const el = box.value
  if (!el) return
  height.value = el.scrollHeight
})

// 列表整体变化后回到顶部
watchPostEffect(() => {
  items.value.length
  box.value?.scrollTo({ top: 0 })
})
```
