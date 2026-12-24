---
skill: vueuse
title: useResizeObserver
category: Elements 元素
names: [useResizeObserver, useMutationObserver]
summary: 观察元素尺寸变化或 DOM 结构变化并回调，替代轮询与手工测量的胶水代码
---

# `useResizeObserver` / `useMutationObserver`

> VueUse（vueuse）· 分类：Elements 元素
> 返回目录：[index.md](../index.md)

## 用途

`useResizeObserver` 监听元素尺寸变化（图表重绘、容器自适应、虚拟列表重新计算）；`useMutationObserver` 监听 DOM 结构或属性变化（第三方插件插入节点、内容渲染完毕后挂载逻辑）。两者都是一次性订阅并在卸载时自动断开，比 `setInterval` 轮询干净得多。

## 何时使用 / 何时不用

- 用：图表容器尺寸变化后需要 `resize()`。
- 用：需要在第三方 DOM 渲染完成后补挂事件或样式。
- 用：需要监听多目标元素的尺寸（传数组）。
- 不用：只需要读一次尺寸，直接 `getBoundingClientRect()`。
- 不用：只需要宽高两个数字，用 `useElementSize`（更省心）。
- 不用：监听可见性，用 `useIntersectionObserver`。

## 签名与返回值

```ts
const { stop, isSupported } = useResizeObserver(target, (entries, observer) => {}, options?)
const { stop: stopMutation } = useMutationObserver(target, (mutations) => {}, options?)
```

| 参数 / 选项                                    | 类型                                                          | 说明与默认值                     |
| ---------------------------------------------- | ------------------------------------------------------------- | -------------------------------- |
| `target`                                       | `MaybeElementRef \| MaybeElementRef[]`                        | 观察目标，支持多个元素           |
| `options.box`                                  | `'content-box' \| 'border-box' \| 'device-pixel-content-box'` | 尺寸盒模型，默认 `'content-box'` |
| `options.childList` / `options.subtree`        | `boolean`                                                     | Mutation 观察子节点/整棵子树     |
| `options.attributes` / `options.characterData` | `boolean`                                                     | 是否观察属性/文本变化            |

返回 `{ isSupported, stop }`，回调签名分别为 `(entries: ResizeObserverEntry[])` 与 `(mutations: MutationRecord[])`。组件卸载自动停止。

## 使用规范

1. 回调在尺寸变化的每一帧都可能触发，里面不要直接做重布局，套一层 `useDebounceFn` 或用 `useRafFn` 合并。
2. `ResizeObserver` 回调里修改被观察元素自身的尺寸会触发循环，浏览器会警告 "loop completed with undelivered notifications"，必要时用 `requestAnimationFrame` 延后。
3. `useMutationObserver` 回调里改 DOM 会再次触发自身，形成自循环，必须加条件或改成 `observer.takeRecords()` 后判断。
4. 一个 `ResizeObserver` 可观察多个元素，列表场景把数组传进去，比每项一个实例省得多。
5. 只有一次需求（如首次渲染后测量）在回调内 `stop()`，否则整页生命周期都在跑。
6. Mutation 的 `subtree: true` 会观察整棵子树，DOM 频繁变动时开销明显，能收窄就收窄。
7. SSR 安全：服务端无观察器，`isSupported` 为 `false`，`setup` 顶层调用不会报错但回调不会执行。
8. 目标用 `v-if` 控制时 ref 会短暂为 `null`，重新挂载后会自动重新观察（前提是传 ref 而非 DOM 快照）。

## 反例

```ts
// 错误：回调里改被观察元素高度，触发无限循环
useResizeObserver(el, ([entry]) => {
  el.value!.style.height = `${entry.contentRect.width}px`
})

// 错误：Mutation 回调里插入节点，自身反复触发
useMutationObserver(el, () => el.value!.appendChild(document.createElement('i')), {
  childList: true,
})
```

## 示例

```vue
<script setup lang="ts">
import { useDebounceFn, useMutationObserver, useResizeObserver } from '@vueuse/core'
import { useTemplateRef } from 'vue'

const chartEl = useTemplateRef<HTMLDivElement>('chart')
const listEl = useTemplateRef<HTMLUListElement>('list')

// 尺寸变化频繁，防抖后再重绘
const redraw = useDebounceFn((w: number, h: number) => {
  if (w && h) chartInstance?.resize(w, h)
}, 120)

useResizeObserver(
  chartEl,
  ([entry]) => {
    const { width, height } = entry.contentRect
    redraw(width, height)
  },
  { box: 'border-box' },
)

// 第三方插件渲染完成后补挂滚动监听
const { stop } = useMutationObserver(
  listEl,
  (mutations) => {
    const added = mutations.some((m) => m.addedNodes.length > 0)
    if (!added) return
    attachThirdPartyPlugin(listEl.value)
    stop() // 只需补挂一次
  },
  { childList: true, subtree: true },
)
</script>

<template>
  <div ref="chart" class="chart" />
  <ul ref="list" />
</template>
```
